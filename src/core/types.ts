
// Domain Entities

export interface ClassInfo {
  id: string;
  name: string; // className
  academicYear: string; // schoolYear
  teacherName: string; // homeroomTeacher
  note?: string;
}

export interface Student {
  id: string;
  name: string; // fullName
  dob: string; // ISO date string
  gender: 'Nam' | 'Nữ';
  address?: string;
  status: 'active' | 'suspended' | 'transferred';
  classId: string;
  parentId: string;
  avatarUrl?: string;
}

export interface Parent {
  id: string;
  name: string; // fullName
  phone: string;
  email: string;
  relationship: string; // Father, Mother, Guardian
  studentId: string; // Link back to student
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT_EXCUSED = 'excused',
  ABSENT_UNEXCUSED = 'unexcused',
  LATE = 'late'
}

export interface Attendance {
  id: string;
  classId: string;
  studentId: string;
  date: string; // ISO date string YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
}

export enum BehaviorType {
  PRAISE = 'PRAISE',
  WARN = 'WARN'
}

export interface Behavior {
  id: string;
  studentId: string;
  date: string;
  type: BehaviorType;
  content: string; // description
  points: number;
}

// Academic Scores
export type ScoreType = 'oral' | '15min' | 'midterm' | 'final';

export interface Score {
  id: string;
  studentId: string;
  subject: string;
  type: ScoreType;
  value: number;
  term: 'HK1' | 'HK2';
}

export interface Announcement {
  id: string;
  classId: string;
  title: string;
  content: string;
  date: string; // createdAt
  target: 'all' | 'parents' | 'students';
  pinned: boolean;
}

export interface Task {
  id: string;
  classId: string;
  title: string;
  description: string;
  dueDate: string;
  requireReply: boolean;
  createdAt: string;
}

export interface TaskReply {
  id: string;
  taskId: string;
  studentId: string;
  parentId: string;
  replyText: string;
  attachmentsJson: string; // stringified string[]
  createdAt: string;
}

export interface MessageThread {
  id: string;
  threadKey: string; // Usually studentId for 1-on-1 parent-teacher chat
  participantsJson: string; // Summary of names
  lastMessageAt: string;
}

export interface Message {
  id: string;
  threadId: string;
  fromRole: 'TEACHER' | 'PARENT' | 'STUDENT';
  content: string;
  createdAt: string;
}

export interface Document {
  id: string;
  classId: string;
  title: string;
  url: string;
  category: string;
  createdAt: string;
}

// Game & Quiz Types
export type QuestionType = 'multiple-choice' | 'true-false' | 'matching' | 'sorting';

export interface Question {
  id: string;
  type: QuestionType;
  content: string;
  options?: string[]; // Array of options for multiple choice OR items to sort
  pairs?: { left: string; right: string }[]; // For matching type
  correctAnswer: string; // Value of correct option (MC/TF) OR JSON string for others if needed
  points: number;
  subject?: string; // e.g. Math, Literature
  grade?: string; // e.g. "10", "11", "12"
}

// Analytics Types
export interface StudentSummary {
  studentId: string;
  studentName: string;
  count: number;
}

export interface ClassReportStats {
  period: string; // "Tuần ..." or "Tháng ..."
  attendanceRate: number;
  totalAbsences: number;
  totalLates: number;
  
  topPraised: StudentSummary[];
  topWarned: StudentSummary[];
  
  tasksAssigned: number;
  tasksOverdue: number; // Based on due dates in this period
  replyRate: number; // Average reply rate for tasks in this period
}

export interface Report {
  id: string;
  studentId: string;
  type: 'weekly' | 'monthly';
  dateRange: string;
  academicPerformance: string; // Summary
  behaviorSummary: string;
  attendanceSummary: string;
  teacherComments: string;
}
