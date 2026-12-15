import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { StatCard, Modal, EmptyState, Button } from '@/components/ui/primitives';

describe('ZARA CRM Design System Components', () => {
  it('renders ZaraLogo wordmark and tagline', () => {
    render(<ZaraLogo showTagline />);
    expect(screen.getByText((_content, el) => el?.textContent === 'ZARA')).toBeInTheDocument();
    expect(screen.getByText('CRM')).toBeInTheDocument();
    expect(screen.getByText('One Platform. Every Business. Infinite Possibilities.')).toBeInTheDocument();
  });

  it('hides wordmark when sidebar logo is collapsed', () => {
    render(<ZaraLogo collapsed />);
    expect(screen.queryByText((_content, el) => el?.textContent === 'ZARA')).not.toBeInTheDocument();
    expect(screen.getByLabelText('ZARA CRM Mark')).toBeInTheDocument();
  });

  it('renders StatCard KPI values and hint text', () => {
    render(<StatCard label="Pipeline Value" value="$124,000" hint="12 open deals" />);
    expect(screen.getByText('Pipeline Value')).toBeInTheDocument();
    expect(screen.getByText('$124,000')).toBeInTheDocument();
    expect(screen.getByText('12 open deals')).toBeInTheDocument();
  });

  it('opens and closes Modal dialog via close button', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Create Lead">
        <p>Form content</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close modal'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders EmptyState with actionable CTA button', () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="No records"
        description="Start by creating one."
        action={<Button onClick={onClick}>Add Record</Button>}
      />,
    );
    fireEvent.click(screen.getByText('Add Record'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

