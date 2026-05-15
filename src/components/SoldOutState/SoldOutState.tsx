import styles from './SoldOutState.module.css';

export function SoldOutState() {
  return (
    <div className={styles.soldOut}>
      <strong>Sold Out</strong>
      <span>This event has reached capacity.</span>
    </div>
  );
}
