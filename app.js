'use strict';
const cdk = require('aws-cdk-lib');
const ecs = require('aws-cdk-lib/aws-ecs');

const app = new cdk.App();
const host = app.node.tryGetContext('host') || '192.168.1.216';
const port = 3100;
const endpoint = `http://${host}:${port}`;
const stack = new cdk.Stack(app, 'GhaLanCacheStack', {
  env: { account: '601394826940', region: 'us-west-2' },
});

const task = new ecs.CfnTaskDefinition(stack, 'CacheTask', {
  family: 'gha-lan-cache',
  requiresCompatibilities: ['EXTERNAL'],
  networkMode: 'host',
  cpu: '256',
  memory: '512',
  volumes: [{ name: 'data', host: { sourcePath: '/var/lib/gha-lan-cache' } }],
  containerDefinitions: [{
    name: 'cache',
    image: 'ghcr.io/falcondev-oss/github-actions-cache-server:10.1.0',
    essential: true,
    user: '65532:65532',
    cpu: 256,
    memory: 512,
    stopTimeout: 60,
    portMappings: [{ containerPort: port, hostPort: port, protocol: 'tcp' }],
    mountPoints: [{ sourceVolume: 'data', containerPath: '/app/.data', readOnly: false }],
    environment: [
      { name: 'HOST', value: host },
      { name: 'PORT', value: String(port) },
      { name: 'API_BASE_URL', value: endpoint },
      { name: 'CACHE_MAX_SIZE_BYTES', value: '53687091200' },
      { name: 'CACHE_FILESYSTEM_MAX_USAGE_PERCENT', value: '70' },
    ],
  }],
});

new ecs.CfnService(stack, 'CacheService', {
  cluster: 'test-btc',
  serviceName: 'gha-lan-cache',
  launchType: 'EXTERNAL',
  desiredCount: 1,
  taskDefinition: task.ref,
  deploymentConfiguration: { minimumHealthyPercent: 0, maximumPercent: 100 },
  placementConstraints: [{ type: 'memberOf', expression: 'attribute:computer == bee-1' }],
});
new cdk.CfnOutput(stack, 'CacheEndpoint', { value: endpoint });

