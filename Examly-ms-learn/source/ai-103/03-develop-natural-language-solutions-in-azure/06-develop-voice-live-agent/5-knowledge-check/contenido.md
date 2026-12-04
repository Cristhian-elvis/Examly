# Module assessment

## Question 1

What are the two authentication methods supported by the Voice Live API?

- OAuth 2.0 and JWT (JSON Web Tokens)
- Basic authentication and API keys
- Microsoft Entra (keyless) and API key

## Question 2

Which protocol is used for avatar streaming integration in Voice Live API?

- HTTP/2
- WebRTC
- gRPC

## Question 3

How do you configure and test Voice Live agent integration in the Foundry Portal?

- You can't - Voice Live is only accessible through the REST API or Python SDK.
- In the Azure Speech in Foundry Tools Voice Live playground
- Enable Voice mode in the agent playground

## Question 4

How can you stop audio playback when a user interrupts the voice agent?

- You can't - the user must wait for the agent to finish.
- Handle the ServerEventType.INPUT_AUDIO_BUFFER_SPEECH_STARTED event
- Reset the Voice Live session and clear the conversation history
