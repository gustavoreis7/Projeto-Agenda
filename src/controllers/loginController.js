const Login = require('../models/loginModel');

exports.index = (req, res) => {
    if (req.session.user) {
        return res.redirect('http://' + req.headers.host + '/'); // Força HTTP
    }

    res.render('login', {
        errors: req.flash('error'),
        successes: req.flash('success'),
        csrfToken: req.csrfToken(),
        layout: 'auth' // Assumindo que você usa layouts
    });
};

exports.register = async (req, res) => {
    try {
        const login = new Login(req.body);
        await login.register();

        if (login.error.length > 0) {
            req.flash('error', login.error);
            return req.session.save(() => res.redirect('http://' + req.headers.host + '/login/index'));
        }

        req.flash('success', 'Cadastro realizado com sucesso!');
        req.session.save(() => res.redirect('http://' + req.headers.host + '/login/index'));

    } catch (e) {
        console.error('ERRO NO REGISTRO:', e);
        req.flash('error', 'Erro interno no servidor');
        res.redirect('http://' + req.headers.host + '/login/index');
    }
};

exports.login = async (req, res) => {
    try {
        const login = new Login(req.body);
        await login.login();

        if (login.error.length > 0) {
            req.flash('error', login.error);
            return req.session.save(() => res.redirect('http://' + req.headers.host + '/login/index'));
        }

        // Configura sessão CORRETAMENTE
        req.session.user = {
            _id: login.user._id.toString(), // Garante que é string
            email: login.user.email,
            sessionExpires: Date.now() + 3600000 // 1 hora
        };

        req.flash('success', 'Login realizado com sucesso!');
        // Redirecionamento HTTP EXPLÍCITO
        req.session.save(() => {
            const redirectUrl = 'http://' + req.headers.host + '/';
            console.log('REDIRECIONANDO PARA:', redirectUrl); // Log para debug
            return res.status(302).redirect(redirectUrl);
        });

    } catch (e) {
        console.error('ERRO NO LOGIN:', e.stack); // Log detalhado
        req.flash('error', 'Credenciais inválidas');

        res.redirect('http://' + req.headers.host + '/login/index');
    }
};

exports.logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('ERRO AO DESTRUIR SESSÃO:', err.stack);
            return res.redirect('http://' + req.headers.host + '/');
        }

        res.clearCookie('connect.sid', {
            path: '/',
            domain: req.hostname,
            httpOnly: true,
            secure: false // FORÇA HTTP
        });

        res.redirect(302, 'http://' + req.headers.host + '/login/index');
    });
};

// Middleware adicional para verificar sessão (opcional)
exports.checkSession = (req, res, next) => {
    if (req.session.user && req.session.user.sessionExpires > Date.now()) {
        return next();
    }
    res.redirect('http://' + req.headers.host + '/login/index');
};
