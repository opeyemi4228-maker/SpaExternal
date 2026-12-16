-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "courseApplicationId" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "line" TEXT NOT NULL DEFAULT 'spa';

-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "outcomes" TEXT[],
    "duration" TEXT NOT NULL,
    "level" TEXT,
    "fee" INTEGER NOT NULL,
    "deposit" INTEGER,
    "image" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseIntake" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "schedule" TEXT,
    "seats" INTEGER NOT NULL,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseIntake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseApplication" (
    "id" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "intakeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "experience" TEXT,
    "motivation" TEXT,
    "payOption" TEXT NOT NULL DEFAULT 'FULL',
    "amountDue" INTEGER NOT NULL,
    "amountPaid" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Course_slug_key" ON "Course"("slug");

-- CreateIndex
CREATE INDEX "CourseIntake_courseId_startDate_idx" ON "CourseIntake"("courseId", "startDate");

-- CreateIndex
CREATE UNIQUE INDEX "CourseApplication_ref_key" ON "CourseApplication"("ref");

-- CreateIndex
CREATE UNIQUE INDEX "CourseApplication_accessToken_key" ON "CourseApplication"("accessToken");

-- CreateIndex
CREATE INDEX "CourseApplication_intakeId_status_idx" ON "CourseApplication"("intakeId", "status");

-- CreateIndex
CREATE INDEX "CourseApplication_email_idx" ON "CourseApplication"("email");

-- CreateIndex
CREATE INDEX "Payment_courseApplicationId_idx" ON "Payment"("courseApplicationId");

-- CreateIndex
CREATE INDEX "Product_line_idx" ON "Product"("line");

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_courseApplicationId_fkey" FOREIGN KEY ("courseApplicationId") REFERENCES "CourseApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseIntake" ADD CONSTRAINT "CourseIntake_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseApplication" ADD CONSTRAINT "CourseApplication_intakeId_fkey" FOREIGN KEY ("intakeId") REFERENCES "CourseIntake"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

