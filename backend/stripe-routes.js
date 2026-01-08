// Add to index.js or separate route file
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Webhook endpoint needs raw body
app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object;
            const customerId = session.customer;
            const userEmail = session.customer_details.email;

            // Update user subscription status
            await prisma.user.update({
                where: { email: userEmail }, // Ideally use stripeCustomerId if stored
                data: {
                    subscriptionStatus: 'pro',
                    stripeCustomerId: customerId
                }
            });
            break;
        // ... handle other events like subscription deleted
        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    res.send();
});

// Create Checkout Session
app.post('/api/billing/create-checkout-session', authenticateUser, async (req, res) => {
    try {
        const session = await stripe.checkout.sessions.create({
            customer_email: req.user.email,
            line_items: [
                {
                    price: 'price_H5ggYwtDq4fbrJ', // Replace with real Price ID
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            success_url: `${req.headers.origin}/?success=true`,
            cancel_url: `${req.headers.origin}/?canceled=true`,
        });

        res.json({ url: session.url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
