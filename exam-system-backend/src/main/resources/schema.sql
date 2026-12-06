PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS sys_user (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    real_name TEXT,
    role TEXT NOT NULL DEFAULT 'ADMIN',
    status INTEGER NOT NULL DEFAULT 1,
    last_login_time TEXT,
    create_time TEXT
);

CREATE TABLE IF NOT EXISTS student (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_no TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    class_name TEXT,
    password TEXT NOT NULL,
    status INTEGER NOT NULL DEFAULT 1,
    exam_status TEXT NOT NULL DEFAULT 'NONE',
    create_time TEXT
);

CREATE TABLE IF NOT EXISTS question (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    options TEXT NOT NULL,
    answer TEXT NOT NULL,
    score INTEGER NOT NULL,
    sort_order INTEGER DEFAULT 0,
    create_time TEXT
);

CREATE TABLE IF NOT EXISTS exam_paper (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    question_order TEXT NOT NULL,
    option_orders TEXT NOT NULL,
    start_time TEXT,
    end_time TEXT,
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    score INTEGER,
    FOREIGN KEY (student_id) REFERENCES student(id)
);

CREATE TABLE IF NOT EXISTS exam_answer (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paper_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    student_answer TEXT,
    is_correct INTEGER,
    score INTEGER,
    answer_time TEXT,
    UNIQUE (paper_id, question_id),
    FOREIGN KEY (paper_id) REFERENCES exam_paper(id),
    FOREIGN KEY (question_id) REFERENCES question(id)
);

CREATE TABLE IF NOT EXISTS score_record (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    paper_id INTEGER NOT NULL,
    total_score INTEGER NOT NULL DEFAULT 0,
    single_score INTEGER NOT NULL DEFAULT 0,
    multiple_score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    submit_time TEXT,
    duration INTEGER,
    UNIQUE (paper_id),
    FOREIGN KEY (student_id) REFERENCES student(id),
    FOREIGN KEY (paper_id) REFERENCES exam_paper(id)
);

CREATE TABLE IF NOT EXISTS score_modify_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    score_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    old_score INTEGER NOT NULL,
    new_score INTEGER NOT NULL,
    operator_id INTEGER,
    operator_name TEXT,
    reason TEXT NOT NULL,
    create_time TEXT
);

CREATE TABLE IF NOT EXISTS sys_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT,
    action TEXT,
    detail TEXT,
    ip TEXT,
    create_time TEXT
);

CREATE INDEX IF NOT EXISTS idx_exam_paper_student_status ON exam_paper(student_id, status);
CREATE INDEX IF NOT EXISTS idx_score_student_submit ON score_record(student_id, submit_time DESC);
CREATE INDEX IF NOT EXISTS idx_answer_paper ON exam_answer(paper_id);
CREATE INDEX IF NOT EXISTS idx_sys_log_time ON sys_log(create_time DESC);
