import React from 'react';
import { motion } from 'framer-motion';
import { EventCard } from './EventCard';
import { EmptyState } from '../common/EmptyState';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function EventGrid({
  events = [],
  viewMode = 'grid',
  emptyMessage,
  onResetFilters
}) {
  const prefersReduced = useReducedMotion();

  if (!events || events.length === 0) {
    return (
      <EmptyState
        title="No matching events found"
        description={emptyMessage || "We couldn't find any events matching your selected criteria. Try changing categories, filters, or searching for a different term."}
        onAction={onResetFilters}
      />
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReduced ? 0 : 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { duration: 0.3 } }
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-4 w-full"
      >
        {events.map((event) => (
          <motion.div key={event.id} variants={itemVariants}>
            <EventCard event={event} viewMode="list" />
          </motion.div>
        ))}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 items-stretch gap-6 w-full sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {events.map((event) => (
        <motion.div key={event.id} variants={itemVariants} className="h-full">
          <EventCard event={event} viewMode="grid" />
        </motion.div>
      ))}
    </motion.div>
  );
}
