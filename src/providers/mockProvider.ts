

import { DataProvider, RESOURCES } from '../core/dataProvider';
import { 
  Attendance, 
  Behavior, 
  Message, 
  Report, 
  TaskReply, 
  AttendanceStatus,
  ClassInfo,
  Student,
  Parent,
  BehaviorType,
  MessageThread,
  ClassReportStats,
  Task,
  Question,
  Score
} from '../core/types';

const STORAGE_PREFIX = 'hms_';
const DELAY_MS = 300; // Simulate network latency

const wait = () => new Promise(resolve => setTimeout(resolve, DELAY_MS));

const generateId = () => Math.random().toString(36).substring(2, 9);

export class MockDataProvider implements DataProvider {
  constructor() {
    this.seedData();
  }

  async syncAll(): Promise<void> {
    await wait();
    console.log("Mock data synced (localStorage)");
  }

  private getKey(resource: string) {
    return `${STORAGE_PREFIX}${resource}`;
  }

  private getData<T>(resource: string): T[] {
    const json = localStorage.getItem(this.getKey(resource));
    return json ? JSON.parse(json) : [];
  }

  private setData<T>(resource: string, data: T[]) {
    localStorage.setItem(this.getKey(resource), JSON.stringify(data));
  }

  seedData() {
    if (localStorage.getItem(this.getKey(RESOURCES.CLASSES))) return;

    console.log("Seeding initial data...");

    const classInfo: ClassInfo = {
      id: 'c1',
      name: '10A1',
      academicYear: '2023-2024',
      teacherName: 'Nguyễn Văn Teacher',
      note: 'Lớp chọn tự nhiên'
    };
    this.setData(RESOURCES.CLASSES, [classInfo]);

    const students: Student[] = [
      { id: 's1', name: 'Nguyễn Văn An', dob: '2008-01-15', gender: 'Nam', classId: 'c1', parentId: 'p1', address: 'Hà Nội', status: 'active' },
      { id: 's2', name: 'Trần Thị Bình', dob: '2008-03-20', gender: 'Nữ', classId: 'c1', parentId: 'p2', address: 'Hà Nam', status: 'active' },
      { id: 's3', name: 'Lê Hoàng Cường', dob: '2008-05-10', gender: 'Nam', classId: 'c1', parentId: 'p3', address: 'Hà Nội', status: 'active' },
    ];
    this.setData(RESOURCES.STUDENTS, students);

    const parents: Parent[] = [
      { id: 'p1', name: 'Nguyễn Văn Bố', phone: '0901234567', email: 'bo.an@example.com', relationship: 'Bố', studentId: 's1' },
      { id: 'p2', name: 'Trần Thị Mẹ', phone: '0909876543', email: 'me.binh@example.com', relationship: 'Mẹ', studentId: 's2' },
      { id: 'p3', name: 'Lê Hoàng Phụ Huynh', phone: '0912341234', email: 'ph.cuong@example.com', relationship: 'Bố', studentId: 's3' },
    ];
    this.setData(RESOURCES.PARENTS, parents);

    this.setData(RESOURCES.ANNOUNCEMENTS, [
      {
        id: 'a1',
        title: 'Lịch nghỉ lễ Quốc Khánh 2/9',
        content: 'Nhà trường thông báo lịch nghỉ lễ từ ngày 01/09 đến hết ngày 04/09. Chúc quý phụ huynh và các em kỳ nghỉ vui vẻ.',
        date: new Date().toISOString(),
        target: 'all',
        classId: 'c1',
        pinned: true
      },
      {
        id: 'a2',
        title: 'Họp phụ huynh đầu năm',
        content: 'Kính mời quý phụ huynh tham gia họp vào 8h00 ngày 15/09 tại phòng 201.',
        date: new Date(Date.now() - 86400000 * 2).toISOString(),
        target: 'parents',
        classId: 'c1',
        pinned: false
      }
    ]);

    this.setData(RESOURCES.DOCUMENTS, [
      {
        id: 'd1',
        title: 'Nội quy lớp học 10A1',
        url: '#',
        category: 'Nội quy',
        classId: 'c1',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      },
      {
        id: 'd2',
        title: 'Thời khóa biểu Học kỳ 1',
        url: '#',
        category: 'Biểu mẫu',
        classId: 'c1',
        createdAt: new Date().toISOString()
      }
    ]);

    this.setData(RESOURCES.TASKS, [
      {
        id: 't1',
        classId: 'c1',
        title: 'Nộp phiếu đăng ký ngoại khóa',
        description: 'Phụ huynh vui lòng điền phiếu và ký tên, nộp lại cho GVCN.',
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString(), // Due in 3 days
        requireReply: true,
        createdAt: new Date().toISOString()
      },
      {
        id: 't2',
        classId: 'c1',
        title: 'Mang dụng cụ vẽ Mỹ thuật',
        description: 'Các em nhớ mang theo màu vẽ và giấy A3 cho tiết Mỹ thuật ngày mai.',
        dueDate: new Date(Date.now() - 86400000).toISOString(), // Overdue
        requireReply: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      }
    ]);

    this.setData(RESOURCES.TASK_REPLIES, [
      {
        id: 'tr1',
        taskId: 't1',
        studentId: 's1',
        parentId: 'p1',
        replyText: 'Gia đình đã gửi phiếu qua Zalo cho thầy ạ.',
        attachmentsJson: '[]',
        createdAt: new Date().toISOString()
      }
    ]);

    this.setData(RESOURCES.BEHAVIORS, [
      {
        id: 'b1',
        studentId: 's1',
        date: new Date().toISOString(),
        type: BehaviorType.PRAISE,
        content: 'Hăng hái phát biểu xây dựng bài',
        points: 10
      },
      {
        id: 'b2',
        studentId: 's2',
        date: new Date(Date.now() - 86400000).toISOString(),
        type: BehaviorType.WARN,
        content: 'Nói chuyện riêng trong giờ',
        points: -5
      }
    ]);

    // Seed Messages
    const threadId = 'th1';
    this.setData(RESOURCES.THREADS, [
      {
        id: threadId,
        threadKey: 's1', // Conversation for Student 1
        participantsJson: JSON.stringify(['Nguyễn Văn Teacher', 'Nguyễn Văn Bố']),
        lastMessageAt: new Date().toISOString()
      }
    ]);
    this.setData(RESOURCES.MESSAGES, [
      {
        id: 'm1',
        threadId: threadId,
        fromRole: 'TEACHER',
        content: 'Chào phụ huynh, em An dạo này học rất tiến bộ.',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'm2',
        threadId: threadId,
        fromRole: 'PARENT',
        content: 'Cảm ơn thầy ạ. Gia đình sẽ nhắc nhở cháu thêm.',
        createdAt: new Date().toISOString()
      }
    ]);

    this.setData(RESOURCES.QUESTIONS, [
       {
         id: 'q1',
         type: 'multiple-choice',
         content: 'Thủ đô của Việt Nam là gì?',
         options: ['Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Huế'],
         correctAnswer: 'Hà Nội',
         points: 10,
         subject: 'Địa lý',
         grade: '10'
       },
       {
         id: 'q2',
         type: 'multiple-choice',
         content: 'Kết quả của phép tính 5 + 7 là?',
         options: ['10', '11', '12', '13'],
         correctAnswer: '12',
         points: 10,
         subject: 'Toán học',
         grade: '10'
       },
       {
         id: 'q3',
         type: 'true-false',
         content: 'Nước sôi ở 100 độ C.',
         correctAnswer: 'Đúng',
         points: 5,
         subject: 'Vật lý',
         grade: '10'
       },
       {
         id: 'q4',
         type: 'matching',
         content: 'Nối các quốc gia với thủ đô tương ứng',
         pairs: [
           { left: 'Việt Nam', right: 'Hà Nội' },
           { left: 'Nhật Bản', right: 'Tokyo' },
           { left: 'Pháp', right: 'Paris' }
         ],
         correctAnswer: '',
         points: 15,
         subject: 'Địa lý',
         grade: '11'
       },
       {
         id: 'q5',
         type: 'sorting',
         content: 'Sắp xếp các số sau theo thứ tự tăng dần',
         options: ['10', '25', '50', '100'],
         correctAnswer: '', // For sorting, the 'options' array stores the CORRECT order
         points: 10,
         subject: 'Toán học',
         grade: '12'
       }
    ]);

    this.setData(RESOURCES.SCORES, [
        { id: 'sc1', studentId: 's1', subject: 'Toán học', type: 'oral', value: 8, term: 'HK1' },
        { id: 'sc2', studentId: 's1', subject: 'Toán học', type: '15min', value: 9, term: 'HK1' },
        { id: 'sc3', studentId: 's2', subject: 'Toán học', type: 'oral', value: 7, term: 'HK1' }
    ]);

    this.setData(RESOURCES.ATTENDANCE, []);
  }

  async list<T>(resource: string, filter?: Record<string, any>): Promise<T[]> {
    await wait();
    let data = this.getData<T>(resource);
    if (filter) {
      data = data.filter(item => {
        return Object.entries(filter).every(([key, value]) => {
            if (value === undefined || value === null || value === '') return true;
            // Handle array includes (e.g. for simple filtering, not implemented deeply here)
            return (item as any)[key] === value;
        });
      });
    }
    return data;
  }

  async get<T>(resource: string, id: string): Promise<T | null> {
    await wait();
    const data = this.getData<T>(resource);
    return data.find((item: any) => item.id === id) || null;
  }

  async add<T>(resource: string, payload: Omit<T, 'id'>): Promise<T> {
    await wait();
    const data = this.getData<T>(resource);
    const newItem = { ...payload, id: generateId() } as T;
    data.push(newItem);
    this.setData(resource, data);
    return newItem;
  }

  async update<T>(resource: string, id: string, payload: Partial<T>): Promise<T> {
    await wait();
    const data = this.getData<T>(resource);
    const index = data.findIndex((item: any) => item.id === id);
    if (index === -1) throw new Error("Item not found");
    
    data[index] = { ...data[index], ...payload };
    this.setData(resource, data);
    return data[index];
  }

  async remove(resource: string, id: string): Promise<void> {
    await wait();
    let data = this.getData(resource);
    data = data.filter((item: any) => item.id !== id);
    this.setData(resource, data);
  }

  // --- Specific Domain Methods ---

  async markAttendance(
    classId: string, 
    date: string, 
    items: { studentId: string; status: AttendanceStatus; note?: string }[]
  ): Promise<void> {
    await wait();
    let allAttendance = this.getData<Attendance>(RESOURCES.ATTENDANCE);
    
    // 1. Remove existing records for this class and date to prevent duplicates
    allAttendance = allAttendance.filter(
      record => !(record.classId === classId && record.date === date)
    );

    // 2. Add new records
    const newRecords: Attendance[] = items.map(item => ({
      id: generateId(),
      classId,
      date,
      studentId: item.studentId,
      status: item.status,
      note: item.note
    }));

    this.setData(RESOURCES.ATTENDANCE, [...allAttendance, ...newRecords]);
  }

  async listAttendanceByStudent(studentId: string, month: string): Promise<Attendance[]> {
    await wait();
    const allAttendance = this.getData<Attendance>(RESOURCES.ATTENDANCE);
    return allAttendance.filter(
      record => record.studentId === studentId && record.date.startsWith(month)
    );
  }

  async addBehavior(data: Omit<Behavior, 'id'>): Promise<Behavior> {
    return this.add<Behavior>(RESOURCES.BEHAVIORS, data);
  }

  async sendMessage(payload: { 
    threadId?: string; 
    threadKey?: string; 
    content: string; 
    fromRole: 'TEACHER' | 'PARENT' | 'STUDENT';
    participantNames?: string;
  }): Promise<Message> {
    await wait();
    let threadId = payload.threadId;

    if (!threadId && payload.threadKey) {
        const threads = this.getData<MessageThread>(RESOURCES.THREADS);
        const existing = threads.find(t => t.threadKey === payload.threadKey);
        if (existing) {
            threadId = existing.id;
        } else {
            const newThread = {
                id: generateId(),
                threadKey: payload.threadKey,
                participantsJson: payload.participantNames || '[]',
                lastMessageAt: new Date().toISOString()
            };
            this.setData(RESOURCES.THREADS, [...threads, newThread]);
            threadId = newThread.id;
        }
    }

    if (!threadId) throw new Error("Cannot send message without thread info");

    const msg = await this.add<Message>(RESOURCES.MESSAGES, {
        threadId,
        content: payload.content,
        fromRole: payload.fromRole,
        createdAt: new Date().toISOString()
    } as any);

    const threads = this.getData<MessageThread>(RESOURCES.THREADS);
    const idx = threads.findIndex(t => t.id === threadId);
    if (idx !== -1) {
        threads[idx] = { ...threads[idx], lastMessageAt: msg.createdAt };
        this.setData(RESOURCES.THREADS, threads);
    }

    return msg;
  }

  async replyTask(payload: Omit<TaskReply, 'id'>): Promise<TaskReply> {
     return this.add<TaskReply>(RESOURCES.TASK_REPLIES, payload);
  }

  // --- Analytics Aggregation ---

  private async calculateStats(classId: string, startDate: Date, endDate: Date, label: string): Promise<ClassReportStats> {
     const startStr = startDate.toISOString().split('T')[0];
     const endStr = endDate.toISOString().split('T')[0];
     
     // 1. Fetch relevant data
     const students = this.getData<Student>(RESOURCES.STUDENTS).filter(s => s.classId === classId);
     const attendance = this.getData<Attendance>(RESOURCES.ATTENDANCE).filter(a => a.classId === classId && a.date >= startStr && a.date <= endStr);
     const behaviors = this.getData<Behavior>(RESOURCES.BEHAVIORS).filter(b => {
        const student = students.find(s => s.id === b.studentId);
        return student && b.date >= startStr && b.date <= endStr; // Date string compare works for ISO
     });
     const tasks = this.getData<Task>(RESOURCES.TASKS).filter(t => t.classId === classId && t.dueDate >= startStr && t.dueDate <= endStr);
     const replies = this.getData<TaskReply>(RESOURCES.TASK_REPLIES); // Filter later

     // 2. Attendance Stats
     let totalPresent = 0;
     let totalAbsences = 0;
     let totalLates = 0;
     attendance.forEach(a => {
        if (a.status === AttendanceStatus.PRESENT) totalPresent++;
        if (a.status === AttendanceStatus.ABSENT_EXCUSED || a.status === AttendanceStatus.ABSENT_UNEXCUSED) totalAbsences++;
        if (a.status === AttendanceStatus.LATE) totalLates++;
     });
     const totalRecords = attendance.length;
     const attendanceRate = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 100;

     // 3. Behavior Stats (Top Students)
     const behaviorMap: Record<string, { praise: number; warn: number; name: string }> = {};
     students.forEach(s => behaviorMap[s.id] = { praise: 0, warn: 0, name: s.name });
     
     behaviors.forEach(b => {
         if (behaviorMap[b.studentId]) {
             if (b.type === BehaviorType.PRAISE) behaviorMap[b.studentId].praise++;
             if (b.type === BehaviorType.WARN) behaviorMap[b.studentId].warn++;
         }
     });

     const topPraised = Object.entries(behaviorMap)
        .sort(([,a], [,b]) => b.praise - a.praise)
        .slice(0, 5)
        .filter(([, val]) => val.praise > 0)
        .map(([id, val]) => ({ studentId: id, studentName: val.name, count: val.praise }));

     const topWarned = Object.entries(behaviorMap)
        .sort(([,a], [,b]) => b.warn - a.warn)
        .slice(0, 5)
        .filter(([, val]) => val.warn > 0)
        .map(([id, val]) => ({ studentId: id, studentName: val.name, count: val.warn }));

     // 4. Task Stats
     let tasksOverdue = 0;
     let replyCount = 0;
     let expectedReplies = 0;
     
     tasks.forEach(t => {
         // Simple logic: if due date passed and < 100% replies?
         // Let's count overdue as "number of tasks where due date < now" (which is true by filter def)
         // And reply rate
         if (t.requireReply) {
             expectedReplies += students.length;
             const taskReplies = replies.filter(r => r.taskId === t.id).length;
             replyCount += taskReplies;
             
             // Check if truly overdue (nobody replied?) - simplistic metric
             if (new Date(t.dueDate) < new Date() && taskReplies < students.length) {
                 tasksOverdue++;
             }
         }
     });

     const replyRate = expectedReplies > 0 ? Math.round((replyCount / expectedReplies) * 100) : 100;

     return {
         period: label,
         attendanceRate,
         totalAbsences,
         totalLates,
         topPraised,
         topWarned,
         tasksAssigned: tasks.length,
         tasksOverdue,
         replyRate
     };
  }

  async reportsWeekly(classId: string, dateInWeek: string): Promise<ClassReportStats> {
    await wait();
    const d = new Date(dateInWeek);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is sunday
    const startOfWeek = new Date(d.setDate(diff));
    const endOfWeek = new Date(d.setDate(diff + 6));
    
    return this.calculateStats(classId, startOfWeek, endOfWeek, `Tuần ${startOfWeek.getDate()}/${startOfWeek.getMonth()+1}`);
  }

  async reportsMonthly(classId: string, month: string): Promise<ClassReportStats> {
     await wait();
     const [y, m] = month.split('-');
     const startOfMonth = new Date(parseInt(y), parseInt(m) - 1, 1);
     const endOfMonth = new Date(parseInt(y), parseInt(m), 0);
     
     return this.calculateStats(classId, startOfMonth, endOfMonth, `Tháng ${m}/${y}`);
  }
}
