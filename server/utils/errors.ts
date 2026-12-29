export class AppError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}
export const notFound = (what = 'Data') => new AppError(404, `${what} tidak ditemukan`)
