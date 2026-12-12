import { createContext } from 'react';

export type ToastTone = 'success' | 'error';
export type ToastFn = (message: string, tone?: ToastTone) => void;

export const ToastContext = createContext<ToastFn | null>(null);
