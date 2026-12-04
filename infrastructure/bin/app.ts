#!/usr/bin/env node
import { App } from 'aws-cdk-lib';
import { BootstrapStack } from '../lib/bootstrap-stack.js';
import { MainStack } from '../lib/main-stack.js';

const app = new App();
const env = {
  ...(process.env.CDK_DEFAULT_ACCOUNT ? { account: process.env.CDK_DEFAULT_ACCOUNT } : {}),
  region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
};

new MainStack(app, 'PhotoSwiper', {
  stackName: 'PhotoSwiper',
  env,
  useCustomDomain: false,
});

new BootstrapStack(app, 'PhotoSwiperBootstrap', {
  stackName: 'PhotoSwiperBootstrap',
  env,
  githubOwner: 'CrispyCabot',
  githubRepo: 'photo-swiper',
  githubOwnerId: '18431358',
  githubRepoId: '1482833380',
});
