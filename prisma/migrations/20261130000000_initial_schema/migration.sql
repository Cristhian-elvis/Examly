PRAGMA foreign_keys=OFF;

CREATE TABLE "Certification" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "name" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "version" TEXT NOT NULL
);
CREATE TABLE "Topic" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "certificationId" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "weightPercent" REAL,
  CONSTRAINT "Topic_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "Certification" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "Question" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "prompt" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "difficulty" TEXT NOT NULL,
  "explanation" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Answer" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "questionId" INTEGER NOT NULL,
  "text" TEXT NOT NULL,
  "isCorrect" BOOLEAN NOT NULL DEFAULT false,
  "order" INTEGER NOT NULL,
  CONSTRAINT "Answer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "QuestionCertification" (
  "questionId" INTEGER NOT NULL,
  "certificationId" INTEGER NOT NULL,
  PRIMARY KEY ("questionId", "certificationId"),
  CONSTRAINT "QuestionCertification_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuestionCertification_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "Certification" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "QuestionTopic" (
  "questionId" INTEGER NOT NULL,
  "topicId" INTEGER NOT NULL,
  PRIMARY KEY ("questionId", "topicId"),
  CONSTRAINT "QuestionTopic_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "QuestionTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "MediaResource" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "questionId" INTEGER,
  "answerId" INTEGER,
  "type" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "altText" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "MediaResource_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MediaResource_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "Answer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Certification_provider_code_version_key" ON "Certification"("provider", "code", "version");
CREATE UNIQUE INDEX "Topic_certificationId_name_key" ON "Topic"("certificationId", "name");
CREATE UNIQUE INDEX "Answer_questionId_order_key" ON "Answer"("questionId", "order");
CREATE INDEX "MediaResource_questionId_order_idx" ON "MediaResource"("questionId", "order");
CREATE INDEX "MediaResource_answerId_order_idx" ON "MediaResource"("answerId", "order");
PRAGMA foreign_keys=ON;
