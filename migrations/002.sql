CREATE TABLE calendar_instances(
 series TEXT NOT NULL REFERENCES records(id),
 due TEXT NOT NULL,
 item TEXT NOT NULL UNIQUE REFERENCES records(id),
 PRIMARY KEY(series,due)
);
CREATE TABLE calendar_progress(
 series TEXT PRIMARY KEY REFERENCES records(id),
 through TEXT NOT NULL
);
