-- CreateEnum
CREATE TYPE "VideoProvider" AS ENUM ('MUX', 'CATBOX');

-- AlterTable
ALTER TABLE "Chapter" ADD COLUMN     "videoProvider" "VideoProvider" NOT NULL DEFAULT 'MUX';

-- CreateTable
CREATE TABLE "CatboxData" (
    "id" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatboxData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CatboxData_chapterId_key" ON "CatboxData"("chapterId");

-- AddForeignKey
ALTER TABLE "CatboxData" ADD CONSTRAINT "CatboxData_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
