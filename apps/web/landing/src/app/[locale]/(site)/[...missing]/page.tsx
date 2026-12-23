import { notFound } from 'next/navigation'

// Any address no page has: the site's "page not found", in the site's frame
export default function MissingPage() {
  notFound()
}
