import styles from './january-reset.module.css';

/** Daylight gained by each day of January, as a share of the 31st's. The same bars are on the PDFs' covers. */
const HEIGHTS = [
  8.0, 9.5, 11.1, 12.9, 14.8, 16.8, 18.9, 21.1, 23.5, 26.0, 28.6, 31.3, 34.1, 37.1, 40.1, 43.2, 46.4, 49.7, 53.1, 56.6, 60.2,
  63.9, 67.6, 71.4, 75.3, 79.3, 83.3, 87.4, 91.5, 95.7, 100,
];

export default function DaylightBars() {
  return (
    <div className={styles.bars} aria-hidden="true">
      {HEIGHTS.map((height) => (
        <i key={height} style={{ height: `${height}%` }} />
      ))}
    </div>
  );
}
