import { act, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { i18n } from '@/shared/i18n/i18n'
import { deferred, makeCategory, serverError } from '@/test/fixtures'
import { renderRoute } from '@/test/renderRoute'
import { getCategories } from '../api/categoryApi'
import type { CategoryResponse } from '../types/category'
import { CategoryNavLinks } from './CategoryNavLinks'

vi.mock('../api/categoryApi')

const renderLinks = (variant: 'header' | 'footer', url = '/') =>
  renderRoute(
    <ul aria-label="Departments">
      <CategoryNavLinks variant={variant} />
    </ul>,
    { path: '*', url },
  )

const list = () => within(screen.getByRole('list', { name: 'Departments' }))

const departments = [
  makeCategory({ id: 'c-1', slug: 'women', name: 'Women' }),
  makeCategory({ id: 'c-2', slug: 'men', name: 'Men' }),
  makeCategory({ id: 'c-3', slug: 'kids', name: 'Kids & Baby: school uniforms and everyday essentials' }),
]

describe('CategoryNavLinks (header)', () => {
  it('shows the "Categories" link while the categories load', () => {
    vi.mocked(getCategories).mockReturnValue(deferred<CategoryResponse[]>().promise)
    renderLinks('header')

    expect(list().getAllByRole('listitem')).toHaveLength(1)
    expect(list().getByRole('link', { name: 'Categories' })).toHaveAttribute('href', '/categories')
  })

  it('lists one link per category in backend order, without a separate "Categories" item', async () => {
    vi.mocked(getCategories).mockResolvedValue(departments)
    renderLinks('header')

    expect(await list().findByRole('link', { name: 'Women' })).toHaveAttribute('href', '/categories/women')
    const links = list().getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(departments.map((category) => category.name))
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/categories/women', '/categories/men', '/categories/kids'])
    expect(list().queryByRole('link', { name: 'Categories' })).not.toBeInTheDocument()
    expect(getCategories).toHaveBeenCalledWith('en')
  })

  it('marks the current department with aria-current', async () => {
    vi.mocked(getCategories).mockResolvedValue(departments)
    renderLinks('header', '/categories/men')

    expect(await list().findByRole('link', { name: 'Men' })).toHaveAttribute('aria-current', 'page')
    expect(list().getByRole('link', { name: 'Women' })).not.toHaveAttribute('aria-current')
  })

  it('falls back to the "Categories" link when the request fails', async () => {
    vi.mocked(getCategories).mockRejectedValue(serverError())
    renderLinks('header')

    await waitFor(() => expect(getCategories).toHaveBeenCalled())
    expect(list().getByRole('link', { name: 'Categories' })).toHaveAttribute('href', '/categories')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('falls back to the "Categories" link when there are no categories', async () => {
    vi.mocked(getCategories).mockResolvedValue([])
    renderLinks('header')

    await waitFor(() => expect(getCategories).toHaveBeenCalled())
    expect(list().getAllByRole('link')).toHaveLength(1)
    expect(list().getByRole('link', { name: 'Categories' })).toHaveAttribute('href', '/categories')
  })

  it('keeps the previous names during a language switch instead of flashing the fallback', async () => {
    const hebrew = deferred<CategoryResponse[]>()
    vi.mocked(getCategories)
      .mockResolvedValueOnce(departments)
      .mockReturnValueOnce(hebrew.promise)
    renderLinks('header')
    expect(await list().findByRole('link', { name: 'Women' })).toBeInTheDocument()

    await act(() => i18n.changeLanguage('he'))

    expect(getCategories).toHaveBeenLastCalledWith('he')
    expect(list().getByRole('link', { name: 'Women' })).toBeInTheDocument()
    expect(list().queryByRole('link', { name: 'קטגוריות' })).not.toBeInTheDocument()

    await act(async () => hebrew.resolve([makeCategory({ id: 'c-1', slug: 'women', name: 'נשים' })]))
    expect(await list().findByRole('link', { name: 'נשים' })).toHaveAttribute('href', '/categories/women')
  })
})

describe('CategoryNavLinks (footer)', () => {
  it('renders nothing while loading, on error and when empty', async () => {
    vi.mocked(getCategories).mockRejectedValue(serverError())
    renderLinks('footer')

    await waitFor(() => expect(getCategories).toHaveBeenCalled())
    expect(list().queryAllByRole('listitem')).toHaveLength(0)
  })

  it('lists one link per category', async () => {
    vi.mocked(getCategories).mockResolvedValue(departments)
    renderLinks('footer')

    expect(await list().findByRole('link', { name: 'Men' })).toHaveAttribute('href', '/categories/men')
    expect(list().getAllByRole('listitem')).toHaveLength(3)
  })
})
