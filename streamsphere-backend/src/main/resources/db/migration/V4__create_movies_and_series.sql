CREATE TABLE movies (
    content_id BIGINT PRIMARY KEY REFERENCES contents(id) ON DELETE CASCADE,
    runtime_minutes INTEGER,
    director VARCHAR(300),
    certification VARCHAR(40),
    production_status VARCHAR(60),
    license_information VARCHAR(300)
);

CREATE TABLE web_series (
    content_id BIGINT PRIMARY KEY REFERENCES contents(id) ON DELETE CASCADE,
    first_air_date DATE,
    last_air_date DATE,
    series_status VARCHAR(40) NOT NULL DEFAULT 'UNKNOWN',
    number_of_seasons INTEGER,
    number_of_episodes INTEGER,
    creator VARCHAR(300)
);
