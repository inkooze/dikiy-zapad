import React from 'react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'gold' | 'danger' | 'green';
}

export const ToastLayer: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => {
  return (
    <div className="toast-layer">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-pill ${t.tone}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
};
