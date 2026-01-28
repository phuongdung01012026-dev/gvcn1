
/**
 * ==========================================
 * WEB QUẢN LÍ LỚP CHỦ NHIỆM - BACKEND API
 * ==========================================
 * NOTE: Sau khi update code, vui lòng DEPLOY LẠI (New Deployment) để code mới có hiệu lực.
 */

function doGet(e) {
  return responseJSON({
    ok: true,
    message: "GAS API is online. Use POST."
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    let body = {};
    
    // Safely parse JSON
    if (e.postData && e.postData.contents) {
      try {
        body = JSON.parse(e.postData.contents);
      } catch (err) {
        return responseJSON({ ok: false, error: "Invalid JSON: " + err.toString() });
      }
    } else if (e.parameter.payload) {
       // Fallback for some test clients
       try { body = JSON.parse(e.parameter.payload); } catch(e){}
    }

    const action = body.action || e.parameter.action;
    const payload = body.payload || {};
    const resource = body.resource || e.parameter.resource; 

    if (!action) return responseJSON({ ok: false, error: "Missing 'action'" });

    let data = null;

    if (action === 'setup') {
      setupDatabase();
      data = "Database initialized";
    } else {
      data = DataService.execute(action, resource, payload);
    }

    return responseJSON({ ok: true, data: data });

  } catch (error) {
    return responseJSON({ ok: false, error: error.toString() });
  } finally {
    lock.releaseLock();
  }
}

function responseJSON(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ----------------------------------------------------------------------------
// DATA SERVICE
// ----------------------------------------------------------------------------

const DataService = {
  execute: function(action, resource, payload) {
    let sheet = null;
    
    // Attempt to get sheet if resource is specified
    if (resource && resource !== 'reports' && action !== 'syncAll') {
        sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(resource);
        
        // Robustness: Only throw if sheet is missing for WRITE operations.
        // For 'list', we will handle null sheet by returning empty array.
        if (!sheet && ['add', 'update', 'remove', 'get'].includes(action)) {
             throw new Error(`Resource/Sheet '${resource}' not found. Please run 'setup' action.`);
        }
    }

    switch (action) {
      case 'syncAll': return this.syncAll();
      case 'list': return this.list(sheet, payload);
      case 'get': return this.get(sheet, payload.id);
      case 'add': return this.add(sheet, payload);
      case 'update': return this.update(sheet, payload.id, payload);
      case 'remove': return this.remove(sheet, payload.id);
      
      case 'markAttendance': return this.markAttendance(payload);
      case 'reportsWeekly': return this.reportsWeekly(payload.classId, payload.date);
      case 'reportsMonthly': return this.reportsMonthly(payload.classId, payload.month);
      default: throw new Error(`Unknown action '${action}'`);
    }
  },

  // NEW: Fetch all critical data in one go
  syncAll: function() {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const resourcesToSync = [
          'classes', 
          'students', 
          'parents', 
          'announcements', 
          'tasks', 
          'task_replies',
          'behaviors',
          'documents',
          'attendance', 
          'scores',
          'questions',
          'threads',
          'messages'
      ];
      
      const result = {};
      resourcesToSync.forEach(name => {
          const sheet = ss.getSheetByName(name);
          if (sheet) {
              result[name] = getSheetData(sheet);
          } else {
              // If sheet missing, return empty array instead of crashing
              result[name] = [];
          }
      });
      return result;
  },

  list: function(sheet, filters) {
    // Graceful fallback for missing sheet
    if (!sheet) return [];

    const data = getSheetData(sheet);
    if (!filters) return data;

    return data.filter(item => {
      for (const key in filters) {
        if (filters[key] === undefined || filters[key] === null || filters[key] === '') continue;
        
        let val = item[key];
        // Normalize Date objects to YYYY-MM-DD string for comparison
        if (val instanceof Date) val = toDateStr(val);
        
        // Loose comparison for numbers/strings
        if (val != filters[key]) return false;
      }
      return true;
    });
  },

  get: function(sheet, id) {
    const data = getSheetData(sheet);
    return data.find(item => item.id == id) || null;
  },

  add: function(sheet, item) {
    if (!item.id) item.id = Utilities.getUuid();
    if (hasColumn(sheet, 'createdAt') && !item.createdAt) {
       item.createdAt = new Date().toISOString();
    }
    
    const headers = getHeaders(sheet);
    const row = headers.map(h => {
        const val = item[h];
        return (val === undefined || val === null) ? "" : val;
    });
    
    sheet.appendRow(row);
    return item;
  },

  update: function(sheet, id, updates) {
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const idIndex = headers.findIndex(h => h.toLowerCase() === 'id');
    if (idIndex === -1) throw new Error("Sheet missing 'id' column");

    let rowIndex = -1;
    let currentItem = {};
    const targetId = String(id);

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIndex]) === targetId) {
        rowIndex = i + 1;
        headers.forEach((h, idx) => { currentItem[h] = data[i][idx]; });
        break;
      }
    }

    if (rowIndex === -1) throw new Error("Item not found");

    const newItem = { ...currentItem, ...updates };
    const newRow = headers.map(h => {
        const val = newItem[h];
        return (val === undefined || val === null) ? "" : val;
    });

    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([newRow]);
    return newItem;
  },

  remove: function(sheet, id) {
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find ID column case-insensitive and robustly
    const idIndex = headers.findIndex(h => h.toLowerCase() === 'id');
    if (idIndex === -1) throw new Error("Sheet missing 'id' column");
    
    const targetId = String(id);

    for (let i = 1; i < data.length; i++) {
      // Compare as strings to ensure matches between numbers/strings
      if (String(data[i][idIndex]) === targetId) {
        sheet.deleteRow(i + 1);
        return { success: true, id };
      }
    }
    throw new Error("Item not found to delete (ID: " + id + ")");
  },

  markAttendance: function(payload) {
    const { classId, date, items } = payload;
    let sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('attendance');
    
    // Auto-create attendance sheet if missing (defensive)
    if (!sheet) {
        setupDatabase(); 
        sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('attendance');
    }

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const classIdIdx = headers.indexOf('classId');
    const dateIdx = headers.indexOf('date');

    // 1. Remove existing records (Handle Date Objects)
    for (let i = data.length - 1; i >= 1; i--) {
       let rowDate = data[i][dateIdx];
       if (rowDate instanceof Date) rowDate = toDateStr(rowDate);
       
       if (data[i][classIdIdx] == classId && rowDate == date) {
         sheet.deleteRow(i + 1);
       }
    }

    // 2. Add new records
    if (items && items.length > 0) {
        const currentHeaders = getHeaders(sheet);
        const rowsToAdd = items.map(item => {
            const obj = {
                id: Utilities.getUuid(),
                classId: classId,
                studentId: item.studentId,
                date: date,
                status: item.status,
                note: item.note
            };
            return currentHeaders.map(h => obj[h] || "");
        });
        sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, currentHeaders.length).setValues(rowsToAdd);
    }
    return { success: true };
  },

  reportsWeekly: function(classId, dateInWeek) {
    const d = new Date(dateInWeek);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const startDate = new Date(d.setDate(diff));
    const endDate = new Date(d.setDate(diff + 6));
    const label = `Tuần ${startDate.getDate()}/${startDate.getMonth()+1}`;
    return this._calculateStats(classId, startDate, endDate, label);
  },

  reportsMonthly: function(classId, monthStr) {
     const parts = monthStr.split('-');
     const y = parseInt(parts[0]);
     const m = parseInt(parts[1]);
     const startDate = new Date(y, m - 1, 1);
     const endDate = new Date(y, m, 0);
     const label = `Tháng ${m}/${y}`;
     return this._calculateStats(classId, startDate, endDate, label);
  },

  _calculateStats: function(classId, startDate, endDate, label) {
     const ss = SpreadsheetApp.getActiveSpreadsheet();
     const startStr = toDateStr(startDate);
     const endStr = toDateStr(endDate);

     const students = getSheetData(ss.getSheetByName('students')).filter(s => s.classId == classId);
     const attendance = getSheetData(ss.getSheetByName('attendance')).filter(a => {
         const d = toDateStr(a.date);
         return a.classId == classId && d >= startStr && d <= endStr;
     });
     
     const studentIds = students.map(s => s.id);
     
     const behaviors = getSheetData(ss.getSheetByName('behaviors')).filter(b => {
         const d = toDateStr(b.date);
         return studentIds.includes(b.studentId) && d >= startStr && d <= endStr;
     });
     
     const tasks = getSheetData(ss.getSheetByName('tasks')).filter(t => {
         const d = toDateStr(t.dueDate);
         return t.classId == classId && d >= startStr && d <= endStr;
     });
     
     const allReplies = getSheetData(ss.getSheetByName('task_replies'));

     let totalPresent = 0, totalAbsences = 0, totalLates = 0;
     attendance.forEach(a => {
        if (a.status === 'present') totalPresent++;
        else if (a.status === 'late') totalLates++;
        else totalAbsences++;
     });
     const attendanceRate = attendance.length > 0 ? Math.round((totalPresent / attendance.length) * 100) : 100;

     const behaviorMap = {};
     students.forEach(s => behaviorMap[s.id] = { praise: 0, warn: 0, name: s.name });
     behaviors.forEach(b => {
         if (behaviorMap[b.studentId]) {
             if (b.type === 'PRAISE') behaviorMap[b.studentId].praise++;
             if (b.type === 'WARN') behaviorMap[b.studentId].warn++;
         }
     });

     const topPraised = Object.keys(behaviorMap)
        .map(id => ({ studentId: id, studentName: behaviorMap[id].name, count: behaviorMap[id].praise }))
        .sort((a,b) => b.count - a.count).slice(0, 5).filter(i => i.count > 0);

     const topWarned = Object.keys(behaviorMap)
        .map(id => ({ studentId: id, studentName: behaviorMap[id].name, count: behaviorMap[id].warn }))
        .sort((a,b) => b.count - a.count).slice(0, 5).filter(i => i.count > 0);

     let tasksOverdue = 0;
     let replyCount = 0;
     let expectedReplies = 0;
     const nowStr = toDateStr(new Date());

     tasks.forEach(t => {
         if (t.requireReply) {
             expectedReplies += students.length;
             const taskReplies = allReplies.filter(r => r.taskId == t.id).length;
             replyCount += taskReplies;
             if (toDateStr(t.dueDate) < nowStr && taskReplies < students.length) tasksOverdue++;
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
};

// Utils
function getHeaders(sheet) {
  if (!sheet) return [];
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
}

function hasColumn(sheet, colName) {
    if (!sheet) return false;
    const headers = getHeaders(sheet);
    return headers.includes(colName);
}

function getSheetData(sheet) {
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const result = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      const val = row[j];
      if (val instanceof Date) {
        obj[headers[j]] = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
      } else {
        obj[headers[j]] = val;
      }
    }
    result.push(obj);
  }
  return result;
}

function toDateStr(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return val;
}

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schema = {
    'classes': { headers: ['id', 'name', 'academicYear', 'teacherName', 'note'], seed: [['c1', '10A1', '2023-2024', 'GV Test', '']] },
    'students': { headers: ['id', 'name', 'dob', 'gender', 'address', 'status', 'classId', 'parentId', 'avatarUrl'], seed: [['s1', 'Học sinh A', '2008-01-01', 'Nam', 'HN', 'active', 'c1', 'p1', '']] },
    'parents': { headers: ['id', 'name', 'phone', 'email', 'relationship', 'studentId'], seed: [['p1', 'Phụ huynh A', '0909', 'a@a.com', 'Bố', 's1']] },
    'attendance': { headers: ['id', 'classId', 'studentId', 'date', 'status', 'note'], seed: [] },
    'behaviors': { headers: ['id', 'studentId', 'date', 'type', 'content', 'points'], seed: [] },
    'scores': { headers: ['id', 'studentId', 'subject', 'type', 'value', 'term'], seed: [] },
    'announcements': { headers: ['id', 'classId', 'title', 'content', 'date', 'target', 'pinned'], seed: [] },
    'tasks': { headers: ['id', 'classId', 'title', 'description', 'dueDate', 'requireReply', 'createdAt'], seed: [] },
    'task_replies': { headers: ['id', 'taskId', 'studentId', 'parentId', 'replyText', 'attachmentsJson', 'createdAt'], seed: [] },
    'documents': { headers: ['id', 'classId', 'title', 'url', 'category', 'createdAt'], seed: [] },
    'questions': { headers: ['id', 'type', 'content', 'options', 'pairs', 'correctAnswer', 'points', 'subject', 'grade'], seed: [] },
    'threads': { headers: ['id', 'threadKey', 'participantsJson', 'lastMessageAt'], seed: [] },
    'messages': { headers: ['id', 'threadId', 'fromRole', 'content', 'createdAt'], seed: [] },
    'settings': { headers: ['key', 'value', 'description'], seed: [['current_term', 'HK1', 'Học kỳ hiện tại']] }
  };

  Object.keys(schema).forEach(sheetName => {
    initSheet(ss, sheetName, schema[sheetName].headers, schema[sheetName].seed);
  });
}

function initSheet(ss, name, headers, seedData) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#f3f4f6");
      sheet.setFrozenRows(1);
    }
    if (seedData && seedData.length > 0) {
       const rowsToAdd = seedData.map(r => {
           while(r.length < headers.length) r.push("");
           return r;
       });
       sheet.getRange(2, 1, rowsToAdd.length, headers.length).setValues(rowsToAdd);
    }
  }
}
