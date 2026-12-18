import { Link, useParams } from 'react-router-dom';
import { findPolicy, POLICY_SECTIONS } from '@/lib/policies';

/** One store policy, with links to the others. */
export default function Policy() {
  const { section } = useParams<{ section: string }>();
  const policy = findPolicy(section);

  if (!policy) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl">Page not found</h1>
        <Link to="/" className="btn-primary mt-6">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="container-page grid gap-12 py-12 md:grid-cols-[220px_1fr]">
      <nav aria-label="Policies" className="md:sticky md:top-24 md:self-start">
        <p className="label-caps text-taupe">Policies</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 md:flex-col md:gap-3">
          {POLICY_SECTIONS.map((s) => (
            <li key={s.id}>
              <Link
                to={`/policies/${s.id}`}
                aria-current={s.id === policy.id ? 'page' : undefined}
                className={`text-sm transition-colors ${s.id === policy.id ? 'text-gold-400' : 'text-taupe hover:text-ivory'}`}
              >
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <article className="max-w-3xl">
        <h1 className="font-display text-4xl font-medium text-ivory">{policy.title}</h1>
        <p className="mt-3 text-beige">{policy.intro}</p>
        <div className="mt-10 space-y-8">
          {policy.points.map((p) => (
            <section key={p.heading}>
              <h2 className="font-display text-xl text-ivory">{p.heading}</h2>
              <p className="mt-2 leading-relaxed text-beige">{p.text}</p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
