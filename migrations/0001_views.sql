-- 389 is the total carried over from the previous counter.
CREATE TABLE views (id INTEGER PRIMARY KEY CHECK (id = 1), count INTEGER NOT NULL);
INSERT INTO views (id, count) VALUES (1, 389);
