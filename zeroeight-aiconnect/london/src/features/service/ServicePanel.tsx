// The service panel (L-2c §4.2): About, Build, Data and Problems for whoever signs in (Q-10 night default; the About
// line says so). Everything comes from what this session has loaded (useServiceReport); nothing is loaded from here
// except /llms and, on `Retry all`, the failed requests again (Q-11 night default (c): no bulk loading).
import { useQueryClient } from '@tanstack/react-query';
import { useAccessQuestionCount } from '../../api/queries';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { APP_BUILD, APP_BUILT_AT, CONTRACT_VERSION } from '../../config';
import { copy } from '../../copy/en';
import { formatDate, formatDateSeries, formatDateTime, formatTime } from '../../lib/dates';
import { basemapRenderer } from '../../map/basemapRenderer';
import { useGeoFrame } from '../../map/useGeoFrame';
import { Button } from '../../ui/Button';
import { cutQuestion, landmarkTitle, modelLabel } from '../landmark/model/labels';
import { ServiceSection } from './ServiceSection';
import type { ServiceReport } from './useServiceReport';
import { retryFailed } from './useServiceSnapshot';
import styles from './ServicePanel.module.css';

export interface ServicePanelProps {
  /** For the button's aria-controls. */
  id: string;
  report: ServiceReport;
}

/** The archive's identity: the first 8 hex digits of its SHA-256, as in its file name (L-2 §3.4). */
const SHA_SHOWN = 8;

export function ServicePanel({ id, report }: ServicePanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const client = useQueryClient();
  const frame = useGeoFrame();
  const renderer = useSyncExternalStore(basemapRenderer.subscribe, basemapRenderer.get);
  const { snapshot, problems, coverage, models } = report;
  const accessHidden = useAccessQuestionCount() ?? 0;

  // The disclosure moves focus into the panel when it opens (L-2 §2.8).
  useEffect(() => {
    panel.current?.focus();
  }, []);

  const build = frame?.build;
  const baseMap =
    renderer === 'simple'
      ? copy.service.build.simple
      : build?.builtAt !== undefined &&
          build.osRelease !== undefined &&
          frame?.archive?.sha256 !== undefined
        ? copy.service.build.baseMap(
            build.builtAt,
            build.osRelease,
            frame.archive.sha256.slice(0, SHA_SHOWN),
          )
        : copy.service.build.unknown;

  const hasProblems = report.count > 0;

  return (
    <div
      ref={panel}
      id={id}
      role="region"
      aria-label={copy.service.panelLabel}
      tabIndex={-1}
      className={styles.panel}
    >
      <ServiceSection heading={copy.service.about.heading}>
        {copy.service.about.lines.map((line) => (
          <p key={line} className={styles.line}>
            {line}
          </p>
        ))}
      </ServiceSection>

      <ServiceSection heading={copy.service.build.heading}>
        <p className={styles.line}>
          {copy.service.build.app(CONTRACT_VERSION, APP_BUILD, formatDateTime(APP_BUILT_AT))}
        </p>
        <p className={styles.line}>{baseMap}</p>
      </ServiceSection>

      <ServiceSection heading={copy.service.data.heading}>
        <p className={styles.line}>
          {snapshot.referenceLoadedAt === undefined
            ? copy.service.data.notLoaded
            : copy.service.data.loadedAt(formatTime(snapshot.referenceLoadedAt))}
        </p>
        <p className={styles.line}>
          {copy.service.data.counts(
            report.landmarks?.length ?? 0,
            report.questions?.length ?? 0,
            models?.length ?? 0,
          )}
        </p>
        <p className={styles.line}>
          {coverage.newestAnswer === undefined
            ? copy.service.data.noAnswers
            : copy.service.data.newestAnswer(formatDate(coverage.newestAnswer))}
        </p>
        {coverage.of !== undefined && (
          <p className={styles.line}>
            {copy.service.data.checked(coverage.checked, coverage.of)}{' '}
            {copy.service.data.checkedScope}
          </p>
        )}
        {accessHidden > 0 && (
          <p className={styles.line}>{copy.service.data.accessHidden(accessHidden)}</p>
        )}
      </ServiceSection>

      <ServiceSection heading={copy.service.problems.heading}>
        {!hasProblems && <p className={styles.line}>{copy.service.problems.none}</p>}

        {problems.emptyByModel.map((row) => (
          <div key={row.modelId} className={styles.problem}>
            <p className={styles.line}>
              {copy.service.problems.emptyByModel(
                modelLabel(models, row.modelId),
                row.empty,
                row.total,
              )}
            </p>
            <ul className={styles.details}>
              {row.questions.map((question) => (
                <li key={question.questionId} dir="auto">
                  {copy.service.problems.emptyQuestion(
                    question.text === undefined
                      ? String(question.questionId)
                      : cutQuestion(question.text),
                    formatDateSeries(question.dates).join(', '),
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {problems.notAnalysed > 0 && (
          <p className={styles.line}>{copy.service.problems.notAnalysed(problems.notAnalysed)}</p>
        )}

        {problems.unknownModels.length > 0 && (
          <div className={styles.problem}>
            <p className={styles.line}>
              {copy.service.problems.unknownModels(problems.unknownModels.length)}
            </p>
            <ul className={styles.details}>
              {problems.unknownModels.map((modelId) => (
                <li key={modelId}>{copy.service.problems.modelId(modelId)}</li>
              ))}
            </ul>
          </div>
        )}

        {problems.untitled.length > 0 && (
          <div className={styles.problem}>
            <p className={styles.line}>
              {copy.service.problems.untitled(problems.untitled.length)}
            </p>
            <ul className={styles.details}>
              {problems.untitled.map((landmarkId) => (
                <li key={landmarkId}>{copy.service.problems.landmarkId(landmarkId)}</li>
              ))}
            </ul>
          </div>
        )}

        {problems.offMap.length > 0 && (
          <div className={styles.problem}>
            <p className={styles.line}>{copy.service.problems.offMap(problems.offMap.length)}</p>
            <ul className={styles.details}>
              {problems.offMap.map((landmark) => (
                <li key={landmark.id} dir="auto">
                  {landmarkTitle(landmark)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {problems.failedRequests.length > 0 && (
          <div className={styles.problem}>
            <p className={styles.line}>
              {copy.service.problems.failedRequests(problems.failedRequests.length)}
            </p>
            <ul className={styles.details}>
              {problems.failedRequests.map((request) => (
                <li key={`${request.endpoint}-${String(request.at)}`} className={styles.endpoint}>
                  {copy.service.problems.failedRow(
                    request.endpoint,
                    request.status,
                    formatTime(request.at),
                  )}
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              className={styles.retry}
              onClick={() => {
                retryFailed(client);
              }}
            >
              {copy.service.problems.retryAll}
            </Button>
          </div>
        )}
      </ServiceSection>
    </div>
  );
}
