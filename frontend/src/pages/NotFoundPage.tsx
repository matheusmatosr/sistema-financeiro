import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <p className="text-5xl font-semibold text-slate-300">404</p>
      <p className="text-slate-600">Página não encontrada.</p>
      <Link to="/" className="btn-primary">
        Voltar ao início
      </Link>
    </div>
  );
}
