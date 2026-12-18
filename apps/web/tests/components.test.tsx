import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { StatCard, Modal, EmptyState, Button } from '@/components/ui/primitives';
import { ScrollToTop } from '@/components/ui/scroll-to-top';

describe('ZYRA CRM Design System Components', () => {
  it('renders ZyraLogo wordmark and tagline', () => {
    render(<ZyraLogo showTagline />);
    expect(screen.getByAltText('Zyra')).toHaveAttribute('src', '/brand/zyra-logo.jpg');
    expect(screen.getByText('CRM')).toBeInTheDocument();
    expect(screen.getByText('One Platform. Every Business. Infinite Possibilities.')).toBeInTheDocument();
  });

  it('hides wordmark when sidebar logo is collapsed', () => {
    render(<ZyraLogo collapsed />);
    expect(screen.queryByText('CRM')).not.toBeInTheDocument();
    expect(screen.getByLabelText('ZYRA CRM Mark')).toHaveAttribute('src', '/brand/zyra-mark.jpg');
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

  it('shows ScrollToTop button after scrolling past threshold and scrolls to top on click', () => {
    const scrollToSpy = vi.fn();
    Object.defineProperty(window, 'scrollTo', { value: scrollToSpy, writable: true });
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true });

    render(<ScrollToTop threshold={300} />);
    const button = screen.getByLabelText('Scroll to top');
    expect(button).toHaveAttribute('aria-hidden', 'true');

    Object.defineProperty(window, 'scrollY', { value: 450, writable: true });
    fireEvent.scroll(window);
    expect(button).toHaveAttribute('aria-hidden', 'false');

    fireEvent.click(button);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});

