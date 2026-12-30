'use client';
import { createContext, useContext } from 'react';
import type { PayMode } from '@/lib/gateway';

const Context = createContext<PayMode>('test');
export const usePayMode = () => useContext(Context);
/** Tells the checkout which kind of payments the server takes. */
export const PayModeProvider = ({ mode, children }: { mode: PayMode; children: React.ReactNode }) => <Context value={mode}>{children}</Context>;
