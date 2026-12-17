import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface Props { id?: string; eyebrow: string; title: string; children: ReactNode }

export default function Section({ id, eyebrow, title, children }: Props) {
  return (
    <motion.section
      id={id}
      className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 md:px-8 md:py-28"
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    >
      <p className="text-[11px] uppercase tracking-[0.35em] text-sand">{eyebrow}</p>
      <h2 className="mt-3 font-display text-4xl md:text-5xl">{title}</h2>
      <div className="mt-10">{children}</div>
    </motion.section>
  );
}
