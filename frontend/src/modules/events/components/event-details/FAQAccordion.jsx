import React from 'react';
import { HelpCircle } from 'lucide-react';
import { AccordionGroup } from '../common/Accordion';

export function FAQAccordion({ faqs = [] }) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <HelpCircle className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-bold text-brandText tracking-tight">
          Frequently Asked Questions
        </h3>
      </div>

      <AccordionGroup items={faqs} />
    </div>
  );
}
