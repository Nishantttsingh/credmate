DROP TABLE IF EXISTS inquiries, payments, accounts, users CASCADE;
CREATE TABLE users(id SERIAL PRIMARY KEY, name TEXT NOT NULL, sample_score INT CHECK(sample_score BETWEEN 300 AND 900));
CREATE TABLE accounts(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
 name TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN('card','loan')), secured BOOLEAN NOT NULL,
 credit_limit INT CHECK(credit_limit>0), balance INT NOT NULL CHECK(balance>=0), opened_on DATE NOT NULL,
 CHECK(kind<>'card' OR credit_limit IS NOT NULL));
CREATE TABLE payments(id SERIAL PRIMARY KEY, account_id INT NOT NULL REFERENCES accounts ON DELETE CASCADE,
 due_on DATE NOT NULL, paid_on DATE, UNIQUE(account_id,due_on));
CREATE TABLE inquiries(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users ON DELETE CASCADE, made_on DATE NOT NULL);
CREATE INDEX ON accounts(user_id);
CREATE INDEX ON inquiries(user_id, made_on);
INSERT INTO users(name,sample_score) VALUES('Demo user',712);
INSERT INTO accounts(user_id,name,kind,secured,credit_limit,balance,opened_on) VALUES
 (1,'Sample credit card','card',false,100000,62000,CURRENT_DATE-800),
 (1,'Sample two-wheeler loan','loan',true,NULL,45000,CURRENT_DATE-400);
INSERT INTO payments(account_id,due_on,paid_on) VALUES
 (1,CURRENT_DATE-90,CURRENT_DATE-91),(1,CURRENT_DATE-60,CURRENT_DATE-48),(2,CURRENT_DATE-30,CURRENT_DATE-31);
INSERT INTO inquiries(user_id,made_on) VALUES(1,CURRENT_DATE-20),(1,CURRENT_DATE-55),(1,CURRENT_DATE-100);
DROP TABLE IF EXISTS completions, goals;
CREATE TABLE completions(user_id INT NOT NULL REFERENCES users ON DELETE CASCADE, challenge_id TEXT NOT NULL,
 done_on DATE NOT NULL, xp INT NOT NULL, PRIMARY KEY(user_id,challenge_id,done_on));
CREATE TABLE goals(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
 title TEXT NOT NULL, progress INT NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100), created_on DATE NOT NULL DEFAULT CURRENT_DATE);
