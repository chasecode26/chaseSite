-- SQLite FTS5 虚拟表无法用 Prisma schema 表达，手写迁移。
-- tokenizer 使用 trigram，使中文任意子串都能命中，无需额外分词服务。
CREATE VIRTUAL TABLE article_fts USING fts5(
  title,
  summary,
  content_md,
  content='articles',
  content_rowid='id',
  tokenize='trigram'
);

CREATE TRIGGER articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO article_fts(rowid, title, summary, content_md)
  VALUES (new.id, new.title, new.summary, new.content_md);
END;

CREATE TRIGGER articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO article_fts(article_fts, rowid, title, summary, content_md)
  VALUES ('delete', old.id, old.title, old.summary, old.content_md);
END;

CREATE TRIGGER articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO article_fts(article_fts, rowid, title, summary, content_md)
  VALUES ('delete', old.id, old.title, old.summary, old.content_md);
  INSERT INTO article_fts(rowid, title, summary, content_md)
  VALUES (new.id, new.title, new.summary, new.content_md);
END;

-- 迁移后立即重建索引，保证触发器建立前的存量数据可检索
INSERT INTO article_fts(article_fts) VALUES('rebuild');
