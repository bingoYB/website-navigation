/** 问仙人 is thinking. Also shown while components/Consult.tsx loads. */
export default function ConsultWaiting() {
  return (
    <>
      <p className="consult-wait">
        <b className="sage" aria-hidden="true">
          仙
        </b>
        仙人在翻目录，稍等片刻…
      </p>
      <i className="consult-line" aria-hidden="true" />
      <i className="consult-line" aria-hidden="true" />
      <i className="consult-line" aria-hidden="true" />
    </>
  );
}
