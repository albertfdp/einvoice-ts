import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { ProbeResult } from './java.ts';

import { detectJava, parseJavaVersion } from './java.ts';

/** What the macOS `/usr/bin/java` stub does when no JDK is installed. */
const MACOS_STUB: ProbeResult = {
  output:
    'The operation couldn’t be completed. Unable to locate a Java Runtime.\nPlease visit http://www.java.com for information on installing Java.\n',
  status: 1,
};

const TEMURIN_21: ProbeResult = {
  output:
    'openjdk version "21.0.4" 2024-07-16 LTS\nOpenJDK Runtime Environment Temurin-21.0.4+7 (build 21.0.4+7-LTS)\n',
  status: 0,
};

const HOME_JAVA = join('/opt/jdk', 'bin', 'java');

describe('detectJava', () => {
  it('runs $JAVA_HOME/bin/java first when JAVA_HOME is set', () => {
    const tried: string[] = [];
    const detection = detectJava({ JAVA_HOME: '/opt/jdk' }, (command, args) => {
      tried.push(`${command} ${args.join(' ')}`);
      return TEMURIN_21;
    });

    expect(detection).toEqual({ found: true, java: HOME_JAVA, version: '21.0.4' });
    expect(tried).toEqual([`${HOME_JAVA} -version`]);
  });

  it('falls back to java on the PATH when $JAVA_HOME/bin/java does not run', () => {
    const tried: string[] = [];
    const detection = detectJava({ JAVA_HOME: '/opt/jdk' }, (command) => {
      tried.push(command);
      return command === 'java' ? TEMURIN_21 : { output: 'spawn ENOENT', status: null };
    });

    expect(detection).toEqual({ found: true, java: 'java', version: '21.0.4' });
    expect(tried).toEqual([HOME_JAVA, 'java']);
  });

  it('runs java from the PATH without JAVA_HOME, or with an empty one', () => {
    expect(detectJava({}, () => TEMURIN_21)).toMatchObject({ found: true, java: 'java' });
    expect(detectJava({ JAVA_HOME: '' }, () => TEMURIN_21)).toMatchObject({ java: 'java' });
  });

  it('treats the macOS stub launcher, which exists but exits non-zero, as no Java', () => {
    expect(detectJava({}, () => MACOS_STUB)).toEqual({
      found: false,
      reason:
        '`java -version` failed (exit 1: The operation couldn’t be completed. Unable to locate a Java Runtime.)',
    });
  });

  it('names every candidate it tried when neither JAVA_HOME nor the PATH has a usable Java', () => {
    expect(
      detectJava({ JAVA_HOME: '/opt/jdk' }, (command) =>
        command === 'java' ? MACOS_STUB : { output: 'spawn ENOENT', status: null },
      ),
    ).toEqual({
      found: false,
      reason: `\`${HOME_JAVA} -version\` failed (not runnable: spawn ENOENT); \`java -version\` failed (exit 1: The operation couldn’t be completed. Unable to locate a Java Runtime.)`,
    });
    expect(detectJava({}, () => ({ output: '', status: 127 }))).toEqual({
      found: false,
      reason: '`java -version` failed (exit 127)',
    });
  });

  it('skips a Java older than 17, naming the version it found', () => {
    const detection = detectJava({}, () => ({
      output: 'java version "1.8.0_402"\nJava(TM) SE Runtime Environment\n',
      status: 0,
    }));

    expect(detection).toEqual({
      found: false,
      reason: '`java` is Java 1.8.0_402; the oracle needs Java 17 or later',
    });
    expect(detectJava({}, () => ({ output: 'openjdk version "11.0.2"', status: 0 }))).toMatchObject(
      {
        found: false,
      },
    );
  });

  it('rejects output without a version', () => {
    expect(detectJava({}, () => ({ output: 'hello', status: 0 }))).toEqual({
      found: false,
      reason: '`java -version` reported no version: hello',
    });
  });

  it('probes for real by default', () => {
    const detection = detectJava({ JAVA_HOME: '/nonexistent-java-home' });

    expect(detection.found ? detection.java : detection.reason).toContain('java');
  });
});

describe('parseJavaVersion', () => {
  it('reads modern and legacy version strings', () => {
    expect(parseJavaVersion('openjdk version "26.0.2.1" 2026-08-18')).toEqual({
      feature: 26,
      version: '26.0.2.1',
    });
    expect(parseJavaVersion('openjdk version "17" 2021-09-14')).toEqual({
      feature: 17,
      version: '17',
    });
    expect(parseJavaVersion('openjdk version "22-ea" 2024-03-19')).toEqual({
      feature: 22,
      version: '22-ea',
    });
    expect(parseJavaVersion('java version "1.8.0_402"')).toEqual({
      feature: 8,
      version: '1.8.0_402',
    });
    expect(parseJavaVersion('java version "x.y"')).toBeUndefined();
    expect(parseJavaVersion('no version here')).toBeUndefined();
  });
});
