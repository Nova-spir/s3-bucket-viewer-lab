const express = require('express');
const {
    S3Client,
    ListBucketsCommand
} = require('@aws-sdk/client-s3');

const {
    SecretsManagerClient,
    GetSecretValueCommand
} = require('@aws-sdk/client-secrets-manager');

const app = express();
const PORT = 3000;

const secretsManager = new SecretsManagerClient({
    region: 'eu-north-1'
});

async function getAWSCredentials() {
    const response = await secretsManager.send(
        new GetSecretValueCommand({
            SecretId: 's3-viewer-lab-credentials'
        })
    );

    return JSON.parse(response.SecretString);
}

app.get('/', async (req, res) => {
    try {
        const credentials = await getAWSCredentials();

        const s3 = new S3Client({
            region: 'eu-north-1',
            credentials: {
                accessKeyId: credentials.accessKeyId,
                secretAccessKey: credentials.secretAccessKey
            }
        });

        const data = await s3.send(
            new ListBucketsCommand({})
        );

        const bucketNames = data.Buckets
            .map(bucket => `<li>${bucket.Name}</li>`)
            .join('');

        res.send(`
            <h1>S3 Bucket Viewer</h1>
            <ul>
                ${bucketNames}
            </ul>
        `);

    } catch (error) {
        console.error(error);
        res.status(500).send('Error retrieving buckets');
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
