
import { DataProvider, RESOURCES } from '../core/dataProvider';
import { 
  Attendance, 
  Behavior, 
  Message, 
  TaskReply, 
  ClassReportStats,
  AttendanceStatus,
  MessageThread
} from '../core/types';

// REPLACE THIS WITH YOUR DEPLOYED GOOGLE APPS SCRIPT WEB APP URL
const API_URL = 'https://script.google.com/macros/s/AKfycbzV0sDpjxuoQOOis1gM-CvaVaY0jTMDqQFoZUq-0wm48LD3mSD6cQZME5B06d9JpKZ3/exec';

export class GoogleScriptProvider implements DataProvider {
  // In-memory cache
  private cache: Record<string, any[]> = {};
  
  // Track if we have fully synced or partially synced
  private isSynced = false;

  private async callAPI(action: string, payload: any = {}, resource?: string) {
    if (!API_URL || API_URL.includes('YOUR_GAS_WEB_APP_URL')) {
        console.warn("API URL not configured in GoogleScriptProvider");
        return null;
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8', 
            },
            body: JSON.stringify({ action, payload, resource })
        });

        const json = await response.json();
        
        if (json && typeof json === 'object' && 'ok' in json) {
            if (!json.ok) throw new Error(json.error || 'Unknown error from GAS');
            return json.data;
        }
        
        if (json && typeof json === 'object' && json.status === 'error') {
            throw new Error(json.message || 'Legacy error from GAS');
        }

        return json;
    } catch (error: any) {
        // Suppress console logging for expected fallback scenarios to reduce noise
        const msg = error.toString();
        const isExpectedError = msg.includes('Unknown action') || msg.includes('not found');
        
        if (!isExpectedError) {
            console.error("GAS API Error:", error);
        }
        throw error;
    }
  }

  // --- Sync Logic ---
  async syncAll(): Promise<void> {
      console.log("Starting full data sync...");
      try {
          const data = await this.callAPI('syncAll');
          if (data) {
              this.cache = data;
              this.isSynced = true;
              console.log("Sync complete. Data cached.");
          }
      } catch (e: any) {
          // Fallback: If backend doesn't support 'syncAll' yet (old deployment),
          // we gracefully fallback to fetching critical resources individually.
          const errorMsg = e.toString();
          if (errorMsg.includes('Unknown action') || (e.message && e.message.includes('Unknown action'))) {
              console.warn("Backend 'syncAll' not found. Falling back to client-side parallel fetch.");
              await this.fallbackClientSideSync();
          } else {
              // Real network error or other issue, rethrow
              throw e;
          }
      }
  }

  private async fallbackClientSideSync() {
      // Define critical resources to pre-load for smooth UX
      const resourcesToLoad = [
          RESOURCES.CLASSES,
          RESOURCES.STUDENTS,
          RESOURCES.ATTENDANCE,
          RESOURCES.BEHAVIORS,
          RESOURCES.ANNOUNCEMENTS,
          RESOURCES.TASKS
      ];

      // Fetch in parallel
      const results = await Promise.allSettled(
          resourcesToLoad.map(r => this.callAPI('list', {}, r).then(data => ({ resource: r, data })))
      );

      results.forEach(res => {
          if (res.status === 'fulfilled') {
              const { resource, data } = res.value;
              this.cache[resource] = data || [];
          } else {
             // If a specific list fails (e.g., sheet not found), just ignore it for now
             // The backend update will fix the 'sheet not found' error by returning []
          }
      });
      
      // We mark as synced so list() will use the cache
      this.isSynced = true; 
      console.log("Fallback sync complete.");
  }

  // --- Generic CRUD with Caching ---

  async list<T>(resource: string, filter?: Record<string, any>): Promise<T[]> {
    // 1. Try Cache First
    // We check this.cache[resource] directly to allow for partial caching
    if (this.cache[resource]) {
        let data = this.cache[resource] as T[];
        
        // Client-side filtering
        if (filter) {
            data = data.filter(item => {
                for (const key in filter) {
                    if (filter[key] === undefined || filter[key] === null || filter[key] === '') continue;
                    // @ts-ignore
                    if (item[key] != filter[key]) return false;
                }
                return true;
            });
        }
        return data;
    }

    // 2. Fallback to API if not cached
    try {
        const result = await this.callAPI('list', filter, resource);
        // Cache the result for future use
        if (result) {
            this.cache[resource] = result;
        }
        return result || [];
    } catch (e) {
        // Return empty array if list fails (e.g. sheet not found) to prevent UI crash
        return []; 
    }
  }

  async get<T>(resource: string, id: string): Promise<T | null> {
    if (this.cache[resource]) {
        return this.cache[resource].find((i: any) => i.id === id) || null;
    }
    return await this.callAPI('get', { id }, resource);
  }

  async add<T>(resource: string, payload: Omit<T, 'id'>): Promise<T> {
    const newItem = await this.callAPI('add', payload, resource);
    // Update Cache
    if (this.cache[resource]) {
        this.cache[resource] = [...this.cache[resource], newItem];
    }
    return newItem;
  }

  async update<T>(resource: string, id: string, payload: Partial<T>): Promise<T> {
    const updatedItem = await this.callAPI('update', { id, ...payload }, resource);
    // Update Cache
    if (this.cache[resource]) {
        this.cache[resource] = this.cache[resource].map((item: any) => 
            item.id === id ? updatedItem : item
        );
    }
    return updatedItem;
  }

  async remove(resource: string, id: string): Promise<void> {
    await this.callAPI('remove', { id }, resource);
    // Update Cache - Use String() to handle potential number/string ID mismatches from Sheet
    if (this.cache[resource]) {
        this.cache[resource] = this.cache[resource].filter((item: any) => String(item.id) !== String(id));
    }
  }

  // --- Domain Specific ---

  async markAttendance(
    classId: string, 
    date: string, 
    items: { studentId: string; status: AttendanceStatus; note?: string }[]
  ): Promise<void> {
    await this.callAPI('markAttendance', { classId, date, items });
    
    // Invalidate local attendance cache to force refresh or manually update
    if (this.cache[RESOURCES.ATTENDANCE]) {
         // Optimistic update: Remove old records for this day
         let att = this.cache[RESOURCES.ATTENDANCE] as Attendance[];
         att = att.filter(a => !(a.classId === classId && a.date.startsWith(date))); 
         
         // Add new records
         const newRecords = items.map(i => ({
             id: 'temp_' + Math.random(),
             classId,
             date,
             studentId: i.studentId,
             status: i.status,
             note: i.note || ''
         }));
         this.cache[RESOURCES.ATTENDANCE] = [...att, ...newRecords];
    }
  }

  async listAttendanceByStudent(studentId: string, month: string): Promise<Attendance[]> {
    const all = await this.list<Attendance>(RESOURCES.ATTENDANCE);
    return all.filter(a => a.studentId === studentId && a.date.startsWith(month));
  }

  async addBehavior(data: Omit<Behavior, 'id'>): Promise<Behavior> {
    return await this.add<Behavior>(RESOURCES.BEHAVIORS, data);
  }

  async sendMessage(payload: { 
    threadId?: string; 
    threadKey?: string; 
    content: string; 
    fromRole: 'TEACHER' | 'PARENT' | 'STUDENT';
    participantNames?: string; 
  }): Promise<Message> {
    
    let threadId = payload.threadId;

    if (!threadId && payload.threadKey) {
        // Find thread by key
        const threads = await this.list<MessageThread>(RESOURCES.THREADS, { threadKey: payload.threadKey });
        if (threads.length > 0) {
            threadId = threads[0].id;
        } else {
            // Create thread
            const newThread = await this.add<MessageThread>(RESOURCES.THREADS, {
                threadKey: payload.threadKey,
                participantsJson: payload.participantNames || '[]',
                lastMessageAt: new Date().toISOString()
            } as any);
            threadId = newThread.id;
        }
    }

    if (!threadId) throw new Error("Could not resolve thread");

    const msg = await this.add<Message>(RESOURCES.MESSAGES, {
        threadId,
        content: payload.content,
        fromRole: payload.fromRole,
        createdAt: new Date().toISOString()
    } as any);

    // Update thread timestamp
    await this.update(RESOURCES.THREADS, threadId, { lastMessageAt: msg.createdAt });

    return msg;
  }

  async replyTask(payload: Omit<TaskReply, 'id'>): Promise<TaskReply> {
    return await this.add<TaskReply>(RESOURCES.TASK_REPLIES, payload);
  }

  async reportsWeekly(classId: string, dateInWeek: string): Promise<ClassReportStats> {
    return await this.callAPI('reportsWeekly', { classId, date: dateInWeek });
  }

  async reportsMonthly(classId: string, month: string): Promise<ClassReportStats> {
    return await this.callAPI('reportsMonthly', { classId, month });
  }
}
