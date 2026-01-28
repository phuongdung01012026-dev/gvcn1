
import { 
  Attendance, 
  AttendanceStatus,
  Behavior, 
  Message, 
  Report, 
  TaskReply,
  ClassReportStats
} from './types';

// Generic CRUD Interface
export interface DataProvider {
  // Sync Data
  syncAll(): Promise<void>;

  // Generic methods
  list<T>(resource: string, filter?: Record<string, any>): Promise<T[]>;
  get<T>(resource: string, id: string): Promise<T | null>;
  add<T>(resource: string, payload: Omit<T, 'id'>): Promise<T>;
  update<T>(resource: string, id: string, payload: Partial<T>): Promise<T>;
  remove(resource: string, id: string): Promise<void>;

  // Specific domain methods
  
  // Bulk save attendance for a class on a specific date
  markAttendance(
    classId: string, 
    date: string, 
    items: { studentId: string; status: AttendanceStatus; note?: string }[]
  ): Promise<void>;

  // Get attendance history for a student
  listAttendanceByStudent(studentId: string, month: string): Promise<Attendance[]>;

  addBehavior(data: Omit<Behavior, 'id'>): Promise<Behavior>;
  
  // Messaging
  sendMessage(payload: { 
    threadId?: string; 
    threadKey?: string; 
    content: string; 
    fromRole: 'TEACHER' | 'PARENT' | 'STUDENT';
    participantNames?: string; 
  }): Promise<Message>;
  
  // Task Reply
  replyTask(payload: Omit<TaskReply, 'id'>): Promise<TaskReply>;
  
  // Reporting - Returns aggregated stats
  reportsWeekly(classId: string, dateInWeek: string): Promise<ClassReportStats>;
  reportsMonthly(classId: string, month: string): Promise<ClassReportStats>;
}

// Resource Constants for type safety in 'resource' string
export const RESOURCES = {
  CLASSES: 'classes',
  STUDENTS: 'students',
  PARENTS: 'parents',
  ATTENDANCE: 'attendance',
  BEHAVIORS: 'behaviors',
  SCORES: 'scores',
  ANNOUNCEMENTS: 'announcements',
  TASKS: 'tasks',
  TASK_REPLIES: 'task_replies',
  MESSAGES: 'messages',
  THREADS: 'threads',
  DOCUMENTS: 'documents',
  REPORTS: 'reports',
  QUESTIONS: 'questions'
};
