'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChevronDown, CircleUser, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { postJson } from '@/lib/client';
import { categories } from '@/lib/catalog';
import type { Role } from '@/lib/types';
import { browsePath, typeFromSlug } from '@/lib/urls';
import { Avatar } from './avatar';
import { Logo } from './logo';

export function SiteHeader({ user }: { user: { name: string; role: Role; photo?: string } | null }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const path = usePathname();
  const active = typeFromSlug(path.split('/')[1]);
  // Visitors get the owner sign-up. Agents and admins go to their own listings. Other accounts cannot add a listing.
  const listHref = !user ? '/signup?role=owner' : user.role === 'agent' || user.role === 'admin' ? '/dashboard?tab=listings' : null;

  async function signOut() {
    await postJson('/api/auth/signout', {});
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface text-text">
      <div className="page-width flex h-(--header-height) items-center gap-4">
        <Logo colour="dark" />
        <nav aria-label="Listing types" className="ml-2 hidden h-full lg:block">
          <ul className="flex h-full">
            {categories.map(c => (
              <li key={c.id} className="h-full">
                <Link
                  href={browsePath({ category: c.id })}
                  aria-current={active === c.id ? 'page' : undefined}
                  className="focus-ring flex h-full items-center border-y-2 border-transparent px-3 text-nav transition-colors hover:text-gold-dark aria-[current=page]:border-b-gold-dark"
                >
                  {c.short}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!user && <Link href="/signin" className="focus-ring flex min-h-11 items-center rounded-input px-3 text-nav transition-colors hover:text-gold-dark">Sign in</Link>}
          {listHref && <Button asChild className="hidden sm:inline-flex"><Link href={listHref}>List a property</Link></Button>}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="hidden font-normal sm:inline-flex" aria-label={`Account menu for ${user.name}`}>
                  {user.photo ? <Avatar name={user.name} photo={user.photo} size={24} /> : <CircleUser strokeWidth={1.5} />}<span className="max-w-32 truncate">{user.name.split(' ')[0]}</span><ChevronDown strokeWidth={1.5} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className="w-56">
                <DropdownMenuItem asChild><Link href="/dashboard"><LayoutDashboard strokeWidth={1.5} />My dashboard</Link></DropdownMenuItem>
                <DropdownMenuItem onSelect={signOut}><LogOut strokeWidth={1.5} />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger className="focus-ring -mr-3 flex size-11 cursor-pointer items-center justify-center rounded-input lg:hidden" aria-label="Open menu"><Menu className="size-5" strokeWidth={1.5} /></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 overflow-y-auto bg-surface text-text outline-none lg:hidden">
                <Dialog.Title className="sr-only">Menu</Dialog.Title>
                <div className="page-width flex h-(--header-height) items-center justify-between border-b border-line">
                  <span onClick={() => setOpen(false)}><Logo colour="dark" /></span>
                  <Dialog.Close className="focus-ring -mr-3 flex size-11 cursor-pointer items-center justify-center rounded-input" aria-label="Close menu"><X className="size-5" strokeWidth={1.5} /></Dialog.Close>
                </div>
                <nav aria-label="Listing types" className="page-width py-4">
                  <ul>
                    {categories.map(c => (
                      <li key={c.id}>
                        <Link
                          href={browsePath({ category: c.id })}
                          onClick={() => setOpen(false)}
                          aria-current={active === c.id ? 'page' : undefined}
                          className="focus-ring flex min-h-12 items-center border-b border-line text-base aria-[current=page]:border-gold-dark aria-[current=page]:font-semibold"
                        >
                          {c.short}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="page-width grid gap-3 pb-8 sm:hidden">
                  {listHref && <Button asChild><Link href={listHref} onClick={() => setOpen(false)}>List a property</Link></Button>}
                  {user ? <>
                    <Button asChild variant="outline"><Link href="/dashboard" onClick={() => setOpen(false)}>My dashboard</Link></Button>
                    <Button variant="outline" onClick={signOut}>Sign out</Button>
                  </> : <Button asChild variant="outline"><Link href="/signin" onClick={() => setOpen(false)}>Sign in</Link></Button>}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
