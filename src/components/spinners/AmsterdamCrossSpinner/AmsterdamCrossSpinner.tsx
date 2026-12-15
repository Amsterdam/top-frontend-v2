import { AmsterdamCrossSpinner as CrossSpinner } from "@amsterdam/ee-ads-rhf"
import styles from "./AmsterdamCrossSpinner.module.css"

/** The spinner of ee-ads-rhf, placed for a page that's still loading. */
export function AmsterdamCrossSpinner() {
  return <CrossSpinner className={styles.fullPageContainer} />
}

export default AmsterdamCrossSpinner
