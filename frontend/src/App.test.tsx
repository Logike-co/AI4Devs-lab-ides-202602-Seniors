import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

const emptyList = {
  items: [],
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 1,
};

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve(emptyList),
    }),
  ) as jest.Mock;
});

test('muestra el directorio y la acción de añadir candidato', async () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /directorio de candidatos/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /añadir nuevo candidato/i })).toBeInTheDocument();
  await waitFor(() => {
    expect(global.fetch).toHaveBeenCalled();
  });
  await waitFor(() => {
    expect(screen.getByText(/Sin resultados con los filtros actuales/i)).toBeInTheDocument();
  });
});
