/**
 * Konversi nilai angka (0–100) menjadi nilai huruf standar.
 * Nilai huruf SELALU dihitung di server, tidak pernah diterima dari client.
 */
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
