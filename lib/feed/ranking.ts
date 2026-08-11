export function calculateTrendingScore(comments24Hours: number, comments24HoursTo7Days: number): number {
  return comments24Hours * 5 + comments24HoursTo7Days;
}
