const Login = require('../models/loginModel');

exports.index = (req, res) => {
    if (req.session.user) return res.render('loginLogado');
    return res.render('login');
};

exports.register = async function (req, res) {
    try {
        const login = new Login(req.body);
        await login.register();
        if (login.error.length > 0) {
            req.flash('error', login.error);
            req.session.save(function () {
                return res.redirect('/login/index');

            });
            return;
        }
        req.flash('success', 'cadastro realizado com sucesso!');

        req.session.save(function () {
            return res.redirect('/login/index');
        });

    } catch (e) {
        console.log(e);
        res.render('404');
    }

}

exports.login = async function (req, res) {
    try {
        const login = new Login(req.body);
        await login.login();
        if (login.error.length > 0) {
            req.flash('error', login.error);
            req.session.save(function () {
                return res.redirect('/login/index');

            });
            return;
        }

        req.flash('success', 'Login realizado com sucesso!');
        req.session.user = login.user;
        req.session.save(function () {
            return res.redirect('/login/index');
        });
    } catch (e) {
        console.log(e);
        return res.render('404');
    }


};
exports.logout = function (req, res) {
    req.session.destroy();
    res.redirect('/');
}