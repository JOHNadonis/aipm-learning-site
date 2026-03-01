"use client";

import { useEffect } from "react";
import { recordLessonStudy } from "@/lib/review";

interface LessonStudyTrackerProps {
  lessonSlug: string;
  lessonTitle: string;
  moduleKey: string;
}

export default function LessonStudyTracker({
  lessonSlug,
  lessonTitle,
  moduleKey,
}: LessonStudyTrackerProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      recordLessonStudy(lessonSlug, lessonTitle, moduleKey);
    }, 3000);

    return () => clearTimeout(timer);
  }, [lessonSlug, lessonTitle, moduleKey]);

  return null;
}
