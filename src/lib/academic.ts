export function toGradeLetter(score: number): string {
  if (score >= 85) return "A";
  if (score >= 80) return "A-";
  if (score >= 75) return "B+";
  if (score >= 70) return "B";
  if (score >= 65) return "B-";
  if (score >= 60) return "C+";
  if (score >= 55) return "C";
  if (score >= 50) return "C-";
  if (score >= 40) return "D";
  return "E";
}

export function averageScore(scores: number[]): number | null {
  if (scores.length === 0) {
    return null;
  }

  return scores.reduce((total, score) => total + score, 0) / scores.length;
}

export function gradeBadgeVariant(
  letter: string,
): "lime" | "purple" | "white" | "danger" {
  if (letter.startsWith("A")) return "lime";
  if (letter.startsWith("B")) return "purple";
  if (letter.startsWith("C")) return "white";
  return "danger";
}

export const GRADE_POINTS: Record<string, number> = {
  A: 4,
  "A-": 3.7,
  "B+": 3.3,
  B: 3,
  "B-": 2.7,
  "C+": 2.3,
  C: 2,
  "C-": 1.7,
  D: 1,
  E: 0,
};

export function gradePointForLetter(letter: string): number {
  return GRADE_POINTS[letter.trim().toUpperCase()] ?? 0;
}

export function gradePointForScore(score: number): number {
  return gradePointForLetter(toGradeLetter(score));
}

export type GradeMetricInput = {
  nilaiAngka: number;
  nilaiHuruf: string;
  sks?: number | null;
  semester: number;
};

export type GradeMetricResult = {
  ips: number | null;
  ipk: number | null;
  semesterSks: number;
  totalSks: number;
  courseCount: number;
  averageScore: number | null;
};

export function calculateGradeMetrics(
  grades: GradeMetricInput[],
  semester: number,
): GradeMetricResult {
  const semesterGrades = grades.filter(
    (grade) => grade.semester === semester,
  );

  function weighted(groups: GradeMetricInput[]) {
    let sks = 0;
    let points = 0;

    for (const grade of groups) {
      const weight = grade.sks ?? 3;
      sks += weight;
      points += gradePointForLetter(grade.nilaiHuruf) * weight;
    }

    return {
      sks,
      score: sks > 0 ? points / sks : null,
    };
  }

  const semesterMetric = weighted(semesterGrades);
  const cumulativeMetric = weighted(grades);

  return {
    ips: semesterMetric.score,
    ipk: cumulativeMetric.score,
    semesterSks: semesterMetric.sks,
    totalSks: cumulativeMetric.sks,
    courseCount: semesterGrades.length,
    averageScore: averageScore(
      semesterGrades.map((grade) => grade.nilaiAngka),
    ),
  };
}
