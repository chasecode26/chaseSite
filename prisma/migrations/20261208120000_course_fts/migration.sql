-- 课程章节全文索引：与文章索引同构，使用 trigram 以支持中文任意子串
CREATE VIRTUAL TABLE course_chapter_fts USING fts5(
  title,
  content_md,
  content='course_chapters',
  content_rowid='id',
  tokenize='trigram'
);

INSERT INTO course_chapter_fts(course_chapter_fts) VALUES('rebuild');

CREATE TRIGGER course_chapters_ai AFTER INSERT ON course_chapters BEGIN
  INSERT INTO course_chapter_fts(rowid, title, content_md)
  VALUES (new.id, new.title, new.content_md);
END;

CREATE TRIGGER course_chapters_ad AFTER DELETE ON course_chapters BEGIN
  INSERT INTO course_chapter_fts(course_chapter_fts, rowid, title, content_md)
  VALUES ('delete', old.id, old.title, old.content_md);
END;

CREATE TRIGGER course_chapters_au AFTER UPDATE ON course_chapters BEGIN
  INSERT INTO course_chapter_fts(course_chapter_fts, rowid, title, content_md)
  VALUES ('delete', old.id, old.title, old.content_md);
  INSERT INTO course_chapter_fts(rowid, title, content_md)
  VALUES (new.id, new.title, new.content_md);
END;
