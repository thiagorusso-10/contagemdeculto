import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  WhatsNewModal,
  WHATS_NEW_STORAGE_KEY,
  WHATS_NEW_VERSION,
} from '../components/WhatsNewModal';

describe('WhatsNewModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('exibe as 4 novidades mais relevantes na primeira abertura para qualquer usuário', () => {
    render(<WhatsNewModal />);

    expect(screen.getByRole('dialog', { name: /Novidades no aplicativo/i })).toBeInTheDocument();
    expect(screen.getByText('INA KIDS unificado')).toBeInTheDocument();
    expect(screen.getByText('Digitação direta em Voluntários')).toBeInTheDocument();
    expect(screen.getByText('Detalhes do culto e Resumo WhatsApp')).toBeInTheDocument();
    expect(screen.getByText('Novo visual e app mais rápido')).toBeInTheDocument();
  });

  it('salva versão no localStorage ao fechar e não reaparece na próxima abertura', () => {
    const { unmount } = render(<WhatsNewModal />);

    fireEvent.click(screen.getByRole('button', { name: /ENTENDI, VAMOS LÁ!/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(WHATS_NEW_STORAGE_KEY)).toBe(WHATS_NEW_VERSION);

    unmount();

    render(<WhatsNewModal />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
