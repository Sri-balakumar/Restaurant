# -*- coding: utf-8 -*-
import base64
import json
import logging
import os
from datetime import datetime, timedelta

from odoo import http
from odoo.http import request, content_disposition

_logger = logging.getLogger(__name__)


class KotAgentDownload(http.Controller):
    """Serve a single, pre-configured KOT print agent .exe.

    The exe binary is identical for everyone; the per-shop config (Odoo URL,
    database, current user's login and a freshly minted API key) travels inside
    the download *filename* as a base64url token. On first launch the agent
    decodes it, so nothing is typed on the shop PC.
    """

    @http.route('/pos_kot_print_online/agent/download', type='http', auth='user')
    def download_agent(self, **kw):
        env = request.env
        base_url = (env['ir.config_parameter'].sudo()
                    .get_param('web.base.url') or '').rstrip('/')
        cfg = {
            'url': base_url,
            'db': request.db,
            'user': env.user.login,
            'password': self._new_api_key(env),
            'poll': 2,
        }
        token = base64.urlsafe_b64encode(
            json.dumps(cfg).encode('utf-8')).decode('ascii').rstrip('=')
        filename = 'KOTAgent-%s.exe' % token

        exe_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
            'agent', 'kotonline.exe')
        if not os.path.exists(exe_path):
            _logger.error('KOT agent exe missing at %s', exe_path)
            return request.not_found()
        with open(exe_path, 'rb') as fh:
            data = fh.read()

        return request.make_response(data, headers=[
            ('Content-Type', 'application/octet-stream'),
            ('Content-Disposition', content_disposition(filename)),
            ('Content-Length', str(len(data))),
        ])

    def _new_api_key(self, env):
        """Mint a fresh API key owned by the current user for RPC login."""
        keys = env['res.users.apikeys']
        try:
            # Persistent key (admin / system users may create these).
            return keys._generate(None, 'KOT Print Agent', None)
        except Exception:
            # Restricted users can't make persistent keys -> long TTL instead.
            return keys._generate(None, 'KOT Print Agent',
                                  datetime.now() + timedelta(days=365))