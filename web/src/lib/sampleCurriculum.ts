import { indexContent } from "../curriculum/contentIndex";
import type {
  ContentIndex,
  CourseOutline,
  CurriculumPackage,
  Lesson,
} from "../curriculum/protocol";

export interface SampleCurriculumBundle {
  lessons: Lesson[];
  outline: CourseOutline;
  content: ContentIndex;
}

export async function loadSampleCurriculum(): Promise<SampleCurriculumBundle> {
  const mod = await import("../../../contracts/fixtures/curriculum-example.json");
  const pkg = mod.default as CurriculumPackage;
  const lessons = pkg.lessons;
  const outline: CourseOutline = {
    course: pkg.courses[0],
    units: pkg.units.map((unit) => ({
      ...unit,
      lessons: lessons.filter((lesson) => lesson.unitId === unit.id),
    })),
  };
  return {
    lessons,
    outline,
    content: indexContent(pkg),
  };
}
