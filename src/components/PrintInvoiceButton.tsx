'use client';

import React from 'react';

interface PrintInvoiceButtonProps {
  className?: string;
  label?: string;
}

export function PrintInvoiceButton({ 
  className = "bg-brand hover:bg-brand-hover text-white font-bold py-2 px-8 rounded transition-colors shadow-md",
  label = "طباعة الفاتورة"
}: PrintInvoiceButtonProps) {
  return (
    <button 
      onClick={() => window.print()}
      className={className}
    >
      {label}
    </button>
  );
}
