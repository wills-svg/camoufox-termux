// playwight-core refuses process.platform === 'android'; we run a Linux-target browser anyway.
Object.defineProperty(process, 'platform', { value: 'linux' });
Object.defineProperty(process, 'arch', { value: 'arm64' });
