// The kinds of account a visitor can open, as the sign-up picker lists them
export type AccountType = 'individual' | 'office' | 'company'

// Each type's name and who it is for are messages: lists.accountTypes.<id>
// and lists.accountTypes.<id>Text
export const ACCOUNT_TYPES: {
  id: AccountType
  icon: string
  iconSize: number
}[] = [
  {
    id: 'individual',
    icon: '/landing/type-individual.svg',
    iconSize: 20,
  },
  {
    id: 'office',
    icon: '/landing/type-office.svg',
    iconSize: 20,
  },
  {
    id: 'company',
    icon: '/landing/type-company.svg',
    iconSize: 25,
  },
]

export const isAccountType = (value: unknown): value is AccountType =>
  ACCOUNT_TYPES.some((type) => type.id === value)
