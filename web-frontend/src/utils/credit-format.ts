export type CreditDisplayValue = number | string | null | undefined

interface FormatCreditAmountOptions {
  fallback?: string
  maximumFractionDigits?: number
  minimumFractionDigits?: number
}

export function formatCreditAmount(
  value: CreditDisplayValue,
  options: FormatCreditAmountOptions = {},
) {
  const {
    fallback = '--',
    maximumFractionDigits = 6,
    minimumFractionDigits = 2,
  } = options

  if (value == null) {
    return fallback
  }

  const numericValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numericValue)) {
    return String(value)
  }

  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits,
    minimumFractionDigits,
  }).format(numericValue)
}
