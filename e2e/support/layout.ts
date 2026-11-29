import { expect, type Locator, type Page } from '@playwright/test'

const TOLERANCE = 1

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth, `page scrollWidth ${scrollWidth} exceeds viewport ${innerWidth}`).toBeLessThanOrEqual(innerWidth)
}

export async function expectNothingOutsideViewport(page: Page): Promise<void> {
  const offenders = await page.evaluate((tolerance) => {
    const width = document.documentElement.clientWidth
    const clipped = (element: Element) => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node)
        if (style.overflowX !== 'visible' || style.clip !== 'auto') return true
      }
      return false
    }
    return Array.from(document.body.querySelectorAll('*'))
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return false
        if (getComputedStyle(element).clip !== 'auto') return false
        if (rect.left >= -tolerance && rect.right <= width + tolerance) return false
        return !clipped(element)
      })
      .slice(0, 5)
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return `<${element.tagName.toLowerCase()}> "${(element.textContent ?? '').trim().slice(0, 40)}" [${Math.round(rect.left)}, ${Math.round(rect.right)}]`
      })
  }, TOLERANCE)
  expect(offenders, 'elements extending beyond the viewport width').toEqual([])
}

export async function expectResponsivePage(page: Page): Promise<void> {
  await expectNoHorizontalScroll(page)
  await expectNothingOutsideViewport(page)
}

export async function expectFullyInViewport(locator: Locator): Promise<void> {
  await locator.scrollIntoViewIfNeeded()
  await expect(locator).toBeVisible()
  await expect(locator).toBeInViewport({ ratio: 1 })
}

type Box = { x: number; y: number; width: number; height: number }

const intersects = (a: Box, b: Box) =>
  a.x < b.x + b.width - TOLERANCE &&
  b.x < a.x + a.width - TOLERANCE &&
  a.y < b.y + b.height - TOLERANCE &&
  b.y < a.y + a.height - TOLERANCE

export async function expectNoOverlap(locators: Record<string, Locator>): Promise<void> {
  const boxes = await Promise.all(
    Object.entries(locators).map(async ([name, locator]) => {
      const box = await locator.boundingBox()
      expect(box, `${name} has no layout box`).not.toBeNull()
      return [name, box!] as const
    }),
  )
  const overlaps: string[] = []
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (intersects(boxes[i]![1], boxes[j]![1])) overlaps.push(`${boxes[i]![0]} overlaps ${boxes[j]![0]}`)
    }
  }
  expect(overlaps).toEqual([])
}

export async function expectMinTouchTarget(locator: Locator, min = 44): Promise<void> {
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  expect(Math.round(box!.height), 'touch target height').toBeGreaterThanOrEqual(min)
}
