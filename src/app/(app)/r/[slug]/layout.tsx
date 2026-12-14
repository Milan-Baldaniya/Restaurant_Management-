'use client'

import { useParams } from 'next/navigation'
import { CartProvider } from '@/store/cart.store'
import '@/i18n/surfaces/guest'

// The guest portal needs no sign-in and never reads one: guests use the public key and the guest_* database functions only, so
// a staff member who opens a guest page in the same browser stays signed in. The cart belongs to this restaurant alone.
export default function Layout({ children }: { children: React.ReactNode }) {
    const { slug } = useParams<{ slug: string }>()
    return <CartProvider slug={slug}>{children}</CartProvider>
}
