/**
 * @file TableSkeleton.jsx
 * @description Enterprise-grade MUI Table Skeleton component to eliminate layout shift during data fetching.
 * Supports rendering as individual table rows (inside an existing <tbody>) or as a standalone table.
 */

import React from 'react';
import { Skeleton, Box } from '@mui/material';

/**
 * TableSkeleton Component.
 *
 * @param {Object} props - Component properties.
 * @param {number} [props.rows=5] - Number of skeleton rows to render.
 * @param {number} [props.columns=4] - Number of columns per row.
 * @param {boolean} [props.asRows=false] - When true, renders <tr> elements for direct use inside <tbody>.
 * @param {string} [props.height='22px'] - Height of the cell skeleton line.
 * @param {string} [props.animation='wave'] - MUI skeleton animation ('wave' | 'pulse' | false).
 * @param {string} [props.className=''] - Optional custom CSS class.
 * @returns {JSX.Element} Table skeleton element.
 */
export function TableSkeleton({
  rows = 5,
  columns = 4,
  asRows = false,
  height = '22px',
  animation = 'wave',
  className = '',
}) {
  // Deterministic varying widths to simulate realistic data shapes
  const getWidthForCell = (rowIndex, colIndex) => {
    const widths = ['85%', '65%', '90%', '50%', '75%', '40%'];
    const index = (rowIndex * 3 + colIndex) % widths.length;
    return widths[index];
  };

  const skeletonRows = Array.from({ length: Math.max(1, rows) });
  const skeletonCols = Array.from({ length: Math.max(1, columns) });

  // Render purely as <tr> elements for embedding within an existing <tbody>
  if (asRows) {
    return (
      <>
        {skeletonRows.map((_, rIdx) => (
          <tr key={`table-skel-row-${rIdx}`} className={className}>
            {skeletonCols.map((_, cIdx) => (
              <td key={`table-skel-cell-${rIdx}-${cIdx}`} style={{ padding: '0.875rem 1rem' }}>
                <Skeleton
                  variant="text"
                  animation={animation}
                  height={height}
                  width={getWidthForCell(rIdx, cIdx)}
                  sx={{ borderRadius: '4px' }}
                />
              </td>
            ))}
          </tr>
        ))}
      </>
    );
  }

  // Standalone Table Skeleton with header and container card
  return (
    <Box
      className={className}
      sx={{
        width: '100%',
        backgroundColor: 'var(--bg-secondary, #ffffff)',
        borderRadius: '8px',
        border: '1px solid var(--border-color, #e9ecef)',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      {/* Table Header Skeleton */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gap: 2,
          padding: '1rem',
          backgroundColor: 'var(--table-header-bg, #f8f9fa)',
          borderBottom: '1px solid var(--border-color, #e9ecef)',
        }}
      >
        {skeletonCols.map((_, cIdx) => (
          <Skeleton
            key={`skel-header-${cIdx}`}
            variant="text"
            animation={animation}
            width="60%"
            height="20px"
            sx={{ fontWeight: 600 }}
          />
        ))}
      </Box>

      {/* Table Rows Skeleton */}
      <Box sx={{ padding: '0.5rem 1rem' }}>
        {skeletonRows.map((_, rIdx) => (
          <Box
            key={`skel-row-${rIdx}`}
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns}, 1fr)`,
              gap: 2,
              padding: '0.85rem 0',
              borderBottom: rIdx < rows - 1 ? '1px solid var(--border-color, #f1f3f5)' : 'none',
              alignItems: 'center',
            }}
          >
            {skeletonCols.map((_, cIdx) => (
              <Skeleton
                key={`skel-cell-${rIdx}-${cIdx}`}
                variant="text"
                animation={animation}
                height={height}
                width={getWidthForCell(rIdx, cIdx)}
                sx={{ borderRadius: '4px' }}
              />
            ))}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default TableSkeleton;
