import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, BookOpen, MessageSquare } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
      <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center', padding: '2.25rem 1.5rem' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            background: '#EFF6FF',
            color: '#2563EB',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 1rem',
          }}
        >
          <AlertTriangle size={32} />
        </div>
        <div className="badge badge-blue" style={{ marginBottom: '0.6rem' }}>404 · Page Not Found</div>
        <h1 style={{ fontSize: '1.6rem', marginBottom: '0.5rem' }}>Sahifa topilmadi</h1>
        <p className="text-muted" style={{ marginBottom: '1.4rem', fontSize: '0.94rem' }}>
          Siz izlayotgan sahifa mavjud emas, ko‘chirilgan yoki havola noto‘g‘ri kiritilgan.
        </p>
        <div className="flex justify-center gap-2" style={{ flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            <Home size={16} /> Bosh sahifa
          </Link>
          <Link to="/learn" className="btn btn-outline">
            <BookOpen size={16} /> Learn
          </Link>
          <Link to="/suhbat" className="btn btn-outline">
            <MessageSquare size={16} /> Chats
          </Link>
        </div>
      </div>
    </div>
  );
}
